import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

function loadEnvWithMock(): any {
    const Module = require('module');
    const originalLoad = Module._load;
    const vscodeMock: any = {
        workspace: { getConfiguration: () => ({ get: () => '' }) }
    };
    Module._load = function (request: string, parent: unknown, isMain: boolean): unknown {
        if (request === 'vscode') { return vscodeMock; }
        return originalLoad.call(this, request, parent, isMain);
    };
    try { return require('../pythonEnv'); }
    finally { Module._load = originalLoad; }
}

test('launchSpec frameworka göre doğru modül ve dosyayı kullanır', () => {
    const env = loadEnvWithMock();
    const python = process.platform === 'win32' ? 'python.exe' : '/usr/bin/python3';
    const quoted = env.quoteTerminalArg(python);

    assert.equal(
        env.launchSpec('/proje', 'fastapi', 'main.py', python),
        `${quoted} -m uvicorn main:app --reload`
    );
    assert.equal(
        env.launchSpec('/proje', 'fastapi', 'api.py', python),
        `${quoted} -m uvicorn api:app --reload`
    );
    assert.equal(
        env.launchSpec('/proje', 'flask', 'app.py', python),
        `${quoted} -m flask --app app run`
    );
    assert.equal(
        env.launchSpec('/proje', 'django', 'manage.py', python),
        `${quoted} manage.py runserver`
    );
    assert.equal(
        env.launchSpec('/proje', 'streamlit', 'dashboard.py', python),
        `${quoted} -m streamlit run dashboard.py`
    );
    assert.equal(
        env.launchSpec('/proje', 'script', 'main.py', python),
        `${quoted} main.py`
    );
});

test('quoteTerminalArg boşluklu yolları platforma uygun kaçılar', () => {
    const env = loadEnvWithMock();
    const value = process.platform === 'win32'
        ? 'C:\\My Projects\\app.py'
        : '/root/My Projects/app.py';
    const quoted = env.quoteTerminalArg(value);
    assert.ok(quoted.includes(value));
    assert.ok(quoted.startsWith(process.platform === 'win32' ? '"' : "'"));
    assert.equal(env.quoteTerminalArg('main.py'), 'main.py');
});

test('launchSpec alt klasör modül yolu ve appName kullanır, geçersizi yoksayar', () => {
    const env = loadEnvWithMock();
    const python = process.platform === 'win32' ? 'python.exe' : '/usr/bin/python3';
    const quoted = env.quoteTerminalArg(python);

    assert.equal(
        env.launchSpec('/proje', 'fastapi', 'api/main.py', python, 'application'),
        `${quoted} -m uvicorn api.main:application --reload`
    );
    assert.equal(
        env.launchSpec('/proje', 'fastapi', 'api.py', python, 'kotu;isim'),
        `${quoted} -m uvicorn api:app --reload`
    );
    assert.equal(
        env.launchSpec('/proje', 'flask', 'web/app.py', python, 'create_app'),
        `${quoted} -m flask --app web.app:create_app run`
    );
});

test('appNameFromSource, hasPyprojectProject ve pickEntryFile doğru çalışır', t => {
    const env = loadEnvWithMock();
    assert.equal(env.appNameFromSource('application = FastAPI()'), 'application');
    assert.equal(env.appNameFromSource('app = Flask(__name__)'), 'app');
    assert.equal(env.appNameFromSource('x = 1'), undefined);

    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pyotobaslat-env-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    assert.equal(env.hasPyprojectProject(root), false);
    fs.writeFileSync(path.join(root, 'pyproject.toml'), '[tool.ruff]\nline-length = 100\n');
    assert.equal(env.hasPyprojectProject(root), false);
    fs.writeFileSync(path.join(root, 'pyproject.toml'), '[project]\nname = "demo"\n');
    assert.equal(env.hasPyprojectProject(root), true);

    fs.mkdirSync(path.join(root, 'api'));
    fs.writeFileSync(path.join(root, 'api', 'main.py'), 'from fastapi import FastAPI\napplication = FastAPI()\n');
    assert.equal(env.pickEntryFile(root, 'fastapi'), 'api/main.py');
    assert.equal(env.pickEntryFile(root, 'generic', 'api/main.py'), 'api/main.py');
    fs.writeFileSync(path.join(root, 'main.py'), 'print("kok")\n');
    assert.equal(env.pickEntryFile(root, 'generic'), 'main.py');
});

test('inspectProjectWithPython gerçek AST ile yorum/string içindeki sahte importları yok sayar', async t => {
    const env = loadEnvWithMock();
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pyotobaslat-ast-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.writeFileSync(path.join(root, 'main.py'), [
        'import os',
        'import requests',
        '# import sahte_modul',
        'METIN = "import hayalet_modul"',
        'from fastapi import FastAPI',
        'application = FastAPI()',
        'API_KEY = os.getenv("API_KEY")'
    ].join('\n'));
    const info = await env.inspectProjectWithPython(root, env.systemPython());
    assert.equal(info.framework, 'fastapi');
    assert.equal(info.appName, 'application');
    assert.ok(info.imports.includes('requests'));
    assert.ok(info.imports.includes('fastapi'));
    assert.ok(!info.imports.includes('sahte_modul'));
    assert.ok(!info.imports.includes('hayalet_modul'));
    assert.ok(!info.imports.includes('os'));
    assert.deepEqual(info.envKeys, ['API_KEY']);
});

test('findCachePaths önbellekleri bulur, .venv içine girmez, çift saymaz', t => {
    const env = loadEnvWithMock();
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pyotobaslat-cache-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.mkdirSync(path.join(root, '__pycache__'));
    fs.writeFileSync(path.join(root, '__pycache__', 'a.pyc'), '');
    fs.mkdirSync(path.join(root, '.pytest_cache'));
    fs.mkdirSync(path.join(root, 'pkg', '__pycache__'), { recursive: true });
    fs.writeFileSync(path.join(root, 'pkg', 'b.pyc'), '');
    fs.mkdirSync(path.join(root, '.venv', '__pycache__'), { recursive: true });
    fs.writeFileSync(path.join(root, 'main.py'), '');
    const { dirs, files } = env.findCachePaths(root);
    assert.deepEqual(
        dirs.map((d: string) => path.relative(root, d)),
        ['.pytest_cache', '__pycache__', path.join('pkg', '__pycache__')].sort()
    );
    assert.deepEqual(files.map((f: string) => path.relative(root, f)), [path.join('pkg', 'b.pyc')]);
});

test('requirementLine sürümü sabitler, geçersiz sürümü yoksayar', () => {
    const env = loadEnvWithMock();
    assert.equal(env.requirementLine('requests', '2.31.0'), 'requests==2.31.0');
    assert.equal(env.requirementLine('requests'), 'requests');
    assert.equal(env.requirementLine('requests', '1.0; rm -rf /'), 'requests');
    assert.equal(env.requirementLine('requests', ''), 'requests');
});

test('installPackages şüpheli paket adlarını reddeder', async () => {
    const env = loadEnvWithMock();
    await assert.rejects(
        () => env.installPackages('/proje', ['--index-url', 'http://evil']),
        /Geçersiz paket adı/
    );
});
