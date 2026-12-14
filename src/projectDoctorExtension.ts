import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import {
    analyzeProject, detectFramework, formatReport,
    type AstProjectInfo, type Framework, type ProjectReport
} from './projectDoctor';
import { IMPORT_TO_PACKAGE, normalizePackageName } from './packageMap';
import {
    appNameFromSource, ensureGitignore, ensureTool, ensureVenv, findCachePaths, findVenvPython,
    hasPyprojectProject, indexArgs, inspectProjectWithPython, installPackages,
    launchSpec, missingImports, pickEntryFile, requirementLine, run, upgradePipTooling, venvPython
} from './pythonEnv';
import {
    healthHtml, performanceHtml, statisticsHtml,
    type ErrorStat, type HealthItem
} from './webviews';

let output: vscode.OutputChannel;

function log(message: string, level: 'INFO' | 'WARN' | 'ERROR' = 'INFO'): void {
    const text = message.trim();
    if (text) { output?.appendLine(`[${new Date().toLocaleTimeString('tr-TR')}] [${level}] ${text}`); }
}

function rootPath(): string | undefined {
    return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
}

function config(): vscode.WorkspaceConfiguration {
    return vscode.workspace.getConfiguration('pyotobaslat');
}

// Gerçek Python AST'si ile analiz (venv varsa). Başarısız olursa undefined:
// çağıran taraf regex tabanlı analize düşer.
async function astInfo(root: string): Promise<AstProjectInfo | undefined> {
    const python = findVenvPython(root);
    if (!python) { return undefined; }
    try { return await inspectProjectWithPython(root, python); } catch { return undefined; }
}

async function analyzeWithAst(root: string): Promise<ProjectReport> {
    return analyzeProject(root, await astInfo(root));
}

// Araç komutları (test, lint, güvenlik) için: ayar açıksa .venv'i hazırlar.
async function pythonForTool(root: string): Promise<string> {
    if (config().get<boolean>('venvOtomatikOlustur', true)) {
        return ensureVenv(root, message => log(message));
    }
    return venvPython(root);
}

function activePythonRel(root: string): string | undefined {
    const editor = vscode.window.activeTextEditor;
    const document = editor?.document;
    if (!document || document.languageId !== 'python' || document.isUntitled) { return undefined; }
    const relative = path.relative(root, document.uri.fsPath);
    if (!relative || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) { return undefined; }
    const parts = relative.split(path.sep);
    if (parts.some(part => ['.venv', 'venv', 'env', 'node_modules', '__pycache__'].includes(part))) { return undefined; }
    if (!relative.endsWith('.py')) { return undefined; }
    return parts.join('/');
}

function entryFile(root: string, framework: Framework): string | undefined {
    return pickEntryFile(root, framework, activePythonRel(root));
}

async function confirmNoDirtyFiles(): Promise<boolean> {
    const dirty = vscode.workspace.textDocuments.filter(
        document => document.isDirty && document.languageId === 'python'
    );
    if (dirty.length === 0) { return true; }
    const choice = await vscode.window.showWarningMessage(
        `${dirty.length} Python dosyasında kaydedilmemiş değişiklik var. Otomatik düzeltme bu dosyaları da değiştirebilir.`,
        'Kaydedip devam et', 'Yine de düzelt', 'İptal'
    );
    if (choice === 'Kaydedip devam et') {
        await Promise.all(dirty.map(document => document.save()));
        return true;
    }
    return choice === 'Yine de düzelt';
}

async function selectInterpreter(root: string, python: string): Promise<void> {
    if (!config().get<boolean>('pythonYorumlayiciyiSec', true)) { return; }
    const settings = vscode.workspace.getConfiguration('python');
    const current = settings.get<string>('defaultInterpreterPath');
    if (current === python) { return; }
    await settings.update('defaultInterpreterPath', python, vscode.ConfigurationTarget.Workspace);
    log(`Python yorumlayıcısı seçildi: ${python}`);
}

interface Solution {
    title: string;
    detail: string;
    fix?: 'pip_install' | 'build_deps';
}

const ERROR_RULES: Array<{ pattern: RegExp; solution: Solution }> = [
    {
        pattern: /ModuleNotFoundError|No module named ['"]/,
        solution: { title: 'Eksik modül', detail: 'Bir Python modülü bulunamadı. Bilinen eşleşmeler otomatik kurulabilir.', fix: 'pip_install' }
    },
    {
        pattern: /subprocess-exited-with-error|Failed building wheel|Getting requirements to build wheel/,
        solution: { title: 'Paket derleme hatası', detail: 'Paket derlenemedi. pip/setuptools/wheel güncellenerek tekrar denenebilir.', fix: 'build_deps' }
    },
    {
        pattern: /No matching distribution found|Could not find a version that satisfies/,
        solution: { title: 'Uyumsuz sürüm', detail: 'Paket bu Python sürümü veya platform için uygun değil.' }
    },
    { pattern: /SyntaxError|IndentationError/, solution: { title: 'Söz dizimi hatası', detail: 'Python dosyasındaki satırı kontrol edin.' } },
    { pattern: /PermissionError/, solution: { title: 'İzin hatası', detail: 'Dosya izinlerini veya sanal ortamı kontrol edin.' } },
    { pattern: /ReadTimeout|ConnectionError|ConnectionReset/, solution: { title: 'Bağlantı hatası', detail: 'İnternet bağlantısını veya pip kaynağını kontrol edin.' } },
    { pattern: /Address already in use/, solution: { title: 'Port meşgul', detail: 'Başka bir uygulama aynı portu kullanıyor.' } }
];

function classify(message: string): Solution | undefined {
    return ERROR_RULES.find(rule => rule.pattern.test(message))?.solution;
}

function recordStat(context: vscode.ExtensionContext, errorType: string, root: string): void {
    if (!config().get<boolean>('hataIstatistikleriKaydet', true)) { return; }
    const stats = context.globalState.get<Record<string, ErrorStat>>('errorStats', {});
    const previous = stats[errorType];
    stats[errorType] = {
        errorType,
        count: (previous?.count || 0) + 1,
        lastDate: new Date().toLocaleString('tr-TR'),
        project: path.basename(root)
    };
    void context.globalState.update('errorStats', stats);
}

function reportFailure(
    context: vscode.ExtensionContext,
    error: unknown,
    root: string,
    record = true
): { message: string; solution?: Solution } {
    const message = error instanceof Error ? error.message : String(error);
    const solution = config().get<boolean>('hataCevirmeniAktif', true) ? classify(message) : undefined;
    if (record) { recordStat(context, solution?.title || 'Bilinmeyen hata', root); }
    log(`${solution?.title || 'Hata'}: ${message}`, 'ERROR');
    return { message, solution };
}

async function notifyFailure(context: vscode.ExtensionContext, error: unknown, root: string): Promise<void> {
    const { message, solution } = reportFailure(context, error, root);
    const choice = await vscode.window.showErrorMessage(
        `PyOtoBaşlat: ${solution?.detail || message}`,
        'Detaylı Yardım', 'Anladım'
    );
    if (choice === 'Detaylı Yardım') {
        void vscode.env.openExternal(vscode.Uri.parse('https://docs.python.org/3/library/exceptions.html'));
    }
}

async function healInstallError(root: string, message: string, progress: vscode.Progress<{ message?: string }>): Promise<boolean> {
    const solution = classify(message);
    if (solution?.fix === 'build_deps') {
        progress.report({ message: 'Build araçları güncelleniyor...' });
        await upgradePipTooling(root, msg => log(msg));
        return true;
    }
    if (solution?.fix === 'pip_install') {
        const modules = [...message.matchAll(/No module named ['"]([\w.]+)['"]/g)]
            .map(match => match[1].split('.')[0]);
        const packages = [...new Set(modules.map(name => IMPORT_TO_PACKAGE[name]).filter(Boolean))] as string[];
        if (packages.length === 0) { return false; }
        progress.report({ message: `Eksik paketler kuruluyor: ${packages.join(', ')}` });
        await installPackages(root, packages, msg => log(msg));
        return true;
    }
    return false;
}

function appendRequirements(root: string, packages: string[], versions?: ReadonlyMap<string, string>): void {
    const file = path.join(root, 'requirements.txt');
    const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const declared = new Set(
        current.split(/\r?\n/)
            .map(line => line.split('#')[0].trim())
            .filter(line => line !== '' && !line.startsWith('-'))
            .map(line => line.match(/^[A-Za-z0-9][A-Za-z0-9._-]*/)?.[0])
            .filter((name): name is string => Boolean(name))
            .map(normalizePackageName)
    );
    const add = packages.filter(pkg => !declared.has(normalizePackageName(pkg)));
    if (add.length === 0) { return; }
    const lines = add.map(pkg => requirementLine(pkg, versions?.get(pkg)));
    fs.writeFileSync(file, `${current.trimEnd()}${current.trimEnd() ? '\n' : ''}${lines.join('\n')}\n`);
    log(`requirements.txt güncellendi: ${lines.join(', ')}`);
}

async function repairMissingPackages(
    root: string,
    progress?: vscode.Progress<{ message?: string }>,
    quiet = false
): Promise<void> {
    if (config().get<boolean>('venvOtomatikOlustur', true)) {
        await ensureVenv(root, message => log(message));
    }
    const report = await analyzeWithAst(root);
    const candidates = report.imports.filter(name => Boolean(IMPORT_TO_PACKAGE[name]));
    progress?.report({ message: 'Importlar .venv içinde doğrulanıyor...' });
    const missing = await missingImports(root, candidates);
    if (missing.length === 0) {
        if (!quiet) { void vscode.window.showInformationMessage('✅ Tüm bilinen modüller kurulu.'); }
        return;
    }
    const packages = [...new Set(missing.map(name => IMPORT_TO_PACKAGE[name]))] as string[];
    const choice = await vscode.window.showWarningMessage(
        `📦 ${missing.length} eksik modül: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? '...' : ''}`,
        "Kur ve requirements.txt'e ekle", 'Sadece kur', 'İptal'
    );
    if (!choice || choice === 'İptal') { return; }
    progress?.report({ message: `Kuruluyor: ${packages.join(', ')}` });
    await installPackages(root, packages, msg => log(msg));
    if (choice.startsWith('Kur ve')) {
        const versions = new Map<string, string>();
        try {
            const python = venvPython(root);
            for (const pkg of packages) {
                try {
                    const shown = await run(python, ['-m', 'pip', 'show', pkg], root, 30000);
                    const version = shown.match(/^Version:\s*(\S+)/m)?.[1];
                    if (version) { versions.set(pkg, version); }
                } catch { /* sürüm okunamadı, satır sürümsüz yazılır */ }
            }
        } catch { /* venv bulunamadı */ }
        appendRequirements(root, packages, versions);
    }
    const stillMissing = await missingImports(root, missing);
    if (stillMissing.length > 0) {
        throw new Error(`Kurulumdan sonra hâlâ eksik: ${stillMissing.join(', ')}`);
    }
    void vscode.window.showInformationMessage(`✅ ${packages.length} paket kuruldu.`);
}

async function autoFix(root: string, progress?: vscode.Progress<{ message?: string }>): Promise<void> {
    progress?.report({ message: 'Ruff hazırlanıyor...' });
    await pythonForTool(root);
    const python = await ensureTool(root, 'ruff', 'ruff', msg => log(msg));
    progress?.report({ message: 'Güvenli düzeltmeler uygulanıyor...' });
    try {
        const result = await run(python, ['-m', 'ruff', 'check', '.', '--fix'], root, 300000);
        log(result || 'Ruff: düzeltilecek sorun bulunamadı.');
    } catch (error) {
        log(`Ruff sonucu: ${error instanceof Error ? error.message : String(error)}`, 'WARN');
    }
    progress?.report({ message: 'Söz dizimi doğrulanıyor...' });
    await run(python, ['-m', 'compileall', '-q', '-x', String.raw`(\.venv|venv|node_modules|__pycache__)`, '.'], root, 300000);
    log('Python söz dizimi doğrulaması başarılı.');
}

async function envWizard(root: string, keys: string[]): Promise<void> {
    const envPath = path.join(root, '.env');
    if (keys.length === 0 || fs.existsSync(envPath)) { return; }
    const choice = await vscode.window.showInformationMessage(
        `🌍 ${keys.length} ortam değişkeni tespit edildi. .env şablonu oluşturulsun mu?`,
        'Şablon Oluştur', 'Sonra'
    );
    if (choice !== 'Şablon Oluştur') { return; }
    fs.writeFileSync(envPath, `# PyOtoBaşlat tarafından oluşturuldu\n\n${keys.map(key => `${key}=\n`).join('')}`);
    ensureGitignore(root, msg => log(msg));
    const document = await vscode.workspace.openTextDocument(envPath);
    await vscode.window.showTextDocument(document);
    log('.env şablonu oluşturuldu.');
}

async function prepare(
    context: vscode.ExtensionContext,
    root: string,
    progress: vscode.Progress<{ message?: string }>
): Promise<void> {
    const cfg = config();
    if (cfg.get<boolean>('venvOtomatikOlustur', true)) {
        await ensureVenv(root, msg => { log(msg); progress.report({ message: msg }); });
    } else {
        venvPython(root);
    }
    if (cfg.get<boolean>('gitignoreGuncelle', true)) { ensureGitignore(root, msg => log(msg)); }
    const python = venvPython(root);
    await selectInterpreter(root, python);

    if (cfg.get<boolean>('otomatikKurulum', true) && fs.existsSync(path.join(root, 'requirements.txt'))) {
        progress.report({ message: 'requirements.txt kuruluyor...' });
        try {
            await run(python, ['-m', 'pip', 'install', '-r', 'requirements.txt'], root, 600000);
            log('requirements.txt kuruldu.');
        } catch (error) {
            const { message } = reportFailure(context, error, root, false);
            if (!cfg.get<boolean>('selfHealingAktif', true) || !await healInstallError(root, message, progress)) {
                throw error;
            }
            progress.report({ message: 'Kurulum tekrar deneniyor...' });
            await run(python, ['-m', 'pip', 'install', '-r', 'requirements.txt'], root, 600000);
            log('Hata düzeltildi, requirements.txt kuruldu.');
        }
    }

    // requirements.txt yoksa ama pyproject.toml paket tanımı içeriyorsa `pip install -e .` dene.
    // Başarısız olursa hazırlamayı durdurma: yalnızca uyarı loglanır, bilinen eksik paketler
    // aşağıdaki onarım adımında yine yakalanır.
    if (cfg.get<boolean>('otomatikKurulum', true)
        && !fs.existsSync(path.join(root, 'requirements.txt'))
        && hasPyprojectProject(root)) {
        progress.report({ message: 'pyproject.toml kuruluyor (pip install -e .)...' });
        try {
            await run(python, ['-m', 'pip', 'install', '--disable-pip-version-check', ...indexArgs(), '-e', '.'], root, 600000);
            log('pyproject.toml paketi kuruldu.');
        } catch (error) {
            const { message } = reportFailure(context, error, root, false);
            let healed = false;
            if (cfg.get<boolean>('selfHealingAktif', true)) {
                try { healed = await healInstallError(root, message, progress); } catch { healed = false; }
            }
            if (healed) {
                try {
                    await run(python, ['-m', 'pip', 'install', '--disable-pip-version-check', ...indexArgs(), '-e', '.'], root, 600000);
                    log('Hata düzeltildi, pyproject.toml paketi kuruldu.');
                } catch (retryError) {
                    log(`pyproject.toml kurulumu atlandı: ${retryError instanceof Error ? retryError.message : String(retryError)}`, 'WARN');
                }
            } else {
                log(`pyproject.toml kurulumu atlandı: ${message}`, 'WARN');
            }
        }
    }

    if (cfg.get<boolean>('otomatikPaketKontrol', true)) {
        await repairMissingPackages(root, progress, true);
    }

    const report = await analyzeWithAst(root);
    if (cfg.get<boolean>('envSihirbaziAktif', true)) { await envWizard(root, report.envKeys); }
    if (cfg.get<boolean>('selfHealingAktif', true) && await confirmNoDirtyFiles()) {
        await autoFix(root, progress);
    } else if (cfg.get<boolean>('selfHealingAktif', true)) {
        log('Kaydedilmemiş dosyalar nedeniyle otomatik düzeltme atlandı.', 'WARN');
    }
}

async function launch(root: string): Promise<void> {
    const selected = config().get<string>('calistirmaModu', 'otomatik');
    const info = await astInfo(root);
    const framework: Framework = selected === 'otomatik'
        ? (info && info.framework !== 'generic' ? info.framework : detectFramework(root))
        : selected as Framework;
    const file = entryFile(root, framework);
    if (!file) { throw new Error('Çalıştırılacak Python dosyası bulunamadı.'); }
    const python = venvPython(root);
    let appName = info?.appName;
    if (!appName) {
        try { appName = appNameFromSource(fs.readFileSync(path.join(root, file), 'utf8')); } catch { appName = undefined; }
    }
    const terminal = vscode.window.terminals.find(item => item.name === '🐍 PyOtoBaşlat')
        || vscode.window.createTerminal('🐍 PyOtoBaşlat');
    terminal.sendText(launchSpec(root, framework, file, python, appName), true);
    terminal.show();
    log(`Başlatıldı: ${framework} / ${file}${appName ? ` (${appName})` : ''}`);
}

async function doctorReport(root: string): Promise<void> {
    const report: ProjectReport = await analyzeWithAst(root);
    const markdown = formatReport(report);
    log(markdown);
    const document = await vscode.workspace.openTextDocument({ content: markdown, language: 'markdown' });
    await vscode.window.showTextDocument(document, { preview: false });
}

async function healthReport(context: vscode.ExtensionContext, root: string): Promise<void> {
    const report = await analyzeWithAst(root);
    const items: HealthItem[] = [];
    try {
        const version = await run(venvPython(root), ['--version'], root, 30000);
        items.push({ category: 'Python', status: 'ok', message: version });
    } catch {
        items.push({ category: 'Python', status: 'error', message: 'Sanal ortam Python bulunamadı.' });
    }
    items.push({
        category: 'Sanal ortam',
        status: findVenvPython(root) ? 'ok' : 'warning',
        message: findVenvPython(root) ? '.venv kullanılabilir' : '.venv bulunamadı'
    });
    items.push({
        category: 'Bağımlılıklar',
        status: report.hasRequirements || report.hasPyproject ? 'ok' : 'warning',
        message: report.hasRequirements || report.hasPyproject ? 'Manifesto mevcut' : 'requirements.txt veya pyproject.toml yok'
    });
    items.push({
        category: '.gitignore',
        status: report.hasGitignore ? 'ok' : 'warning',
        message: report.hasGitignore ? 'Mevcut' : 'Eksik; .env ve .venv riski'
    });
    try {
        const missing = await missingImports(root, report.imports.filter(name => IMPORT_TO_PACKAGE[name]));
        items.push({
            category: 'Paketler',
            status: missing.length === 0 ? 'ok' : 'error',
            message: missing.length === 0 ? 'Bilinen modüller kurulu' : `${missing.length} eksik: ${missing.slice(0, 3).join(', ')}`
        });
    } catch {
        items.push({ category: 'Paketler', status: 'warning', message: 'Tarama yapılamadı' });
    }
    try {
        const outdated = await run(venvPython(root), ['-m', 'pip', 'list', '--outdated', '--format=columns'], root, 60000);
        const count = outdated.split(/\r?\n/)
            .map(line => line.trim())
            .filter(line => line !== '' && !/^(Package|-)/i.test(line)).length;
        items.push({
            category: 'Güncellik',
            status: count > 0 ? 'warning' : 'ok',
            message: count > 0 ? `${count} paket güncellenebilir` : 'Tüm paketler güncel'
        });
    } catch {
        items.push({ category: 'Güncellik', status: 'warning', message: 'Kontrol yapılamadı' });
    }
    const testHits = await Promise.all(
        ['**/test_*.py', '**/*_test.py', '**/tests/**/*.py']
            .map(pattern => vscode.workspace.findFiles(pattern, '**/{.venv,node_modules}/**'))
    );
    const tests = [...new Map(testHits.flat().map(file => [file.fsPath, file] as const)).values()];
    items.push({
        category: 'Testler',
        status: tests.length > 0 ? 'ok' : 'warning',
        message: tests.length > 0 ? `${tests.length} test dosyası` : 'Test dosyası bulunamadı'
    });
    if (report.envKeys.length > 0) {
        items.push({
            category: '.env',
            status: fs.existsSync(path.join(root, '.env')) ? 'ok' : 'warning',
            message: fs.existsSync(path.join(root, '.env'))
                ? `${report.envKeys.length} değişken, dosya mevcut`
                : `${report.envKeys.length} değişken tanımlı ama .env yok`
        });
    }
    const stats = Object.values(context.globalState.get<Record<string, ErrorStat>>('errorStats', {}));
    if (stats.length > 0) {
        items.push({
            category: 'Hata geçmişi',
            status: 'info',
            message: `${stats.reduce((sum, stat) => sum + stat.count, 0)} hata kaydedildi`
        });
    }
    const panel = vscode.window.createWebviewPanel('pyotobaslatSaglik', '🏥 Proje Sağlık Raporu', vscode.ViewColumn.One, {});
    panel.webview.html = healthHtml(items);
}

async function securityScan(root: string): Promise<void> {
    await pythonForTool(root);
    const python = await ensureTool(root, 'pip_audit', 'pip-audit', msg => log(msg));
    try {
        const result = await run(python, ['-m', 'pip_audit', '--desc', 'on'], root, 300000);
        log(`pip-audit:\n${result}`);
        void vscode.window.showInformationMessage('🔒 Güvenlik taraması tamamlandı. Çıktıyı panelde görebilirsiniz.');
    } catch (error) {
        log(`pip-audit bulguları:\n${error instanceof Error ? error.message : String(error)}`, 'WARN');
        void vscode.window.showWarningMessage('🔒 Güvenlik açığı bulundu veya tarama başarısız. Çıktıyı panelde görebilirsiniz.');
    }
    output.show(true);
}

async function runTests(root: string): Promise<void> {
    const runner = config().get<string>('testCalistirici', 'pytest');
    const python = await pythonForTool(root);
    const args = runner === 'unittest'
        ? ['-m', 'unittest', 'discover', '-v']
        : ['-m', 'pytest', '-q'];
    if (runner !== 'unittest') { await ensureTool(root, 'pytest', 'pytest', msg => log(msg)); }
    try {
        log(`Testler (${runner}):\n${await run(python, args, root, 300000)}`);
    } catch (error) {
        log(`Testler (${runner}) tamamlanamadı:\n${error instanceof Error ? error.message : String(error)}`, 'WARN');
    }
    output.show(true);
}

async function qualityCheck(root: string): Promise<void> {
    const tool = config().get<string>('kodKalitesiAraci', 'ruff');
    await pythonForTool(root);
    const python = await ensureTool(root, tool, tool, msg => log(msg));
    const args = tool === 'ruff'
        ? ['-m', 'ruff', 'check', '.']
        : tool === 'flake8'
            ? ['-m', 'flake8', '--max-line-length=120', '.']
            : ['-m', 'pylint', '--recursive=y', '--disable=C0114,C0115,C0116', '.'];
    try {
        log(`${tool}:\n${await run(python, args, root, 300000)}`);
    } catch (error) {
        log(`${tool} sonucu:\n${error instanceof Error ? error.message : String(error)}`, 'WARN');
    }
    output.show(true);
}

async function performanceProfile(root: string): Promise<void> {
    const framework = detectFramework(root);
    const file = entryFile(root, framework);
    if (!file) { throw new Error('Profil edilecek Python dosyası bulunamadı.'); }
    if (framework !== 'generic') {
        const choice = await vscode.window.showWarningMessage(
            `Bu proje ${framework} olarak algılandı. Profil çalıştırılırken sunucu başlayabilir ve işlem uzun sürebilir. Yine de profillensin mi?`,
            { modal: true }, 'Yine de profille', 'İptal'
        );
        if (choice !== 'Yine de profille') { return; }
    }
    let result = '';
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: '⚡ Performans profili çıkarılıyor...',
        cancellable: false
    }, async () => {
        try {
            result = await run(venvPython(root), ['-m', 'cProfile', '-s', 'cumulative', file], root, 300000);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            if (!message.includes('ncalls')) { throw error; }
            result = message;
        }
    });
    const panel = vscode.window.createWebviewPanel(
        'pyotobaslatPerformans', '⚡ Performans Raporu', vscode.ViewColumn.One, { enableScripts: true }
    );
    panel.webview.html = performanceHtml(result);
}

async function cleanEnvironment(root: string): Promise<void> {
    const choice = await vscode.window.showWarningMessage(
        '🧹 Önbellekler (__pycache__, .pytest_cache, .mypy_cache, .ruff_cache, .tox ve .pyc) silinecek. Devam?',
        { modal: true }, 'Evet, Temizle'
    );
    if (choice !== 'Evet, Temizle') { return; }
    let deleted = 0;
    const { dirs, files } = findCachePaths(root);
    for (const dir of dirs) {
        try { fs.rmSync(dir, { recursive: true, force: true }); deleted++; } catch { /* atla */ }
    }
    for (const file of files) {
        try { fs.unlinkSync(file); deleted++; } catch { /* atla */ }
    }
    const python = findVenvPython(root);
    if (python) {
        try { await run(python, ['-m', 'pip', 'cache', 'purge'], root, 60000); } catch { /* atla */ }
    }
    void vscode.window.showInformationMessage(`🧹 ${deleted} öğe temizlendi.`);
}

export function activate(context: vscode.ExtensionContext): void {
    output = vscode.window.createOutputChannel('PyOtoBaşlat');
    context.subscriptions.push(output);
    log('PyOtoBaşlat başlatıldı.');

    const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    status.command = 'pyotobaslat.ortamiSaglikRaporu';
    status.tooltip = 'PyOtoBaşlat: Proje Sağlık Kontrolü';
    context.subscriptions.push(status);

    const refreshStatus = (): void => {
        const root = rootPath();
        if (!root) { status.text = '$(circle-slash) PyOtoBaşlat'; status.show(); return; }
        const report = analyzeProject(root);
        const errors = report.findings.filter(item => item.severity === 'error').length;
        const warnings = report.findings.filter(item => item.severity === 'warning').length;
        status.text = errors > 0
            ? `$(error) PyOtoBaşlat ${errors}`
            : warnings > 0 ? `$(warning) PyOtoBaşlat ${warnings}` : '$(check) PyOtoBaşlat';
        status.show();
    };
    refreshStatus();
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = (): void => {
        if (refreshTimer) { clearTimeout(refreshTimer); }
        refreshTimer = setTimeout(() => { refreshTimer = undefined; refreshStatus(); }, 400);
    };
    context.subscriptions.push(
        vscode.workspace.onDidChangeWorkspaceFolders(refreshStatus),
        vscode.workspace.onDidSaveTextDocument(document => {
            if (document.languageId === 'python') { scheduleRefresh(); }
        }),
        { dispose: () => { if (refreshTimer) { clearTimeout(refreshTimer); } } }
    );

    const register = (id: string, action: () => Promise<void>): void => {
        context.subscriptions.push(vscode.commands.registerCommand(id, async () => {
            try { await action(); refreshStatus(); }
            catch (error) { await notifyFailure(context, error, rootPath() || ''); }
        }));
    };
    const requireRoot = (): string => {
        const root = rootPath();
        if (!root) { throw new Error('Önce bir proje klasörü açın.'); }
        return root;
    };

    register('pyotobaslat.hazirlaVeCalistir', async () => {
        const root = requireRoot();
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '🐍 PyOtoBaşlat', cancellable: false
        }, async progress => { await prepare(context, root, progress); });
        await launch(root);
    });
    register('pyotobaslat.koduDuzelt', async () => {
        if (!await confirmNoDirtyFiles()) { return; }
        await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: '✨ Güvenli düzeltme' }, async progress => {
            await autoFix(requireRoot(), progress);
        });
        void vscode.window.showInformationMessage('✅ Güvenli düzeltmeler uygulandı, söz dizimi doğrulandı.');
    });
    register('pyotobaslat.projeSaglikKontrolu', async () => { await doctorReport(requireRoot()); });
    register('pyotobaslat.hataIstatistikleri', async () => {
        const stats = Object.values(context.globalState.get<Record<string, ErrorStat>>('errorStats', {}));
        const panel = vscode.window.createWebviewPanel(
            'pyotobaslatIstatistik', '📊 Hata İstatistikleri', vscode.ViewColumn.One, {}
        );
        panel.webview.html = statisticsHtml(stats);
    });
    register('pyotobaslat.ortamiSaglikRaporu', async () => { await healthReport(context, requireRoot()); });
    register('pyotobaslat.paketleriGuncelle', async () => {
        await repairMissingPackages(requireRoot());
    });
    register('pyotobaslat.guvenlikTaramasi', async () => { await securityScan(requireRoot()); });
    register('pyotobaslat.testleriCalistir', async () => { await runTests(requireRoot()); });
    register('pyotobaslat.kodKalitesi', async () => { await qualityCheck(requireRoot()); });
    register('pyotobaslat.performansAnalizi', async () => { await performanceProfile(requireRoot()); });
    register('pyotobaslat.ortamiTemizle', async () => { await cleanEnvironment(requireRoot()); });
    register('pyotobaslat.ayarlarAc', async () => {
        await vscode.commands.executeCommand('workbench.action.openSettings', '@ext:Lionapp1.pyotobaslat');
    });
}

export function deactivate(): void {
    log('PyOtoBaşlat kapatıldı.');
    output?.dispose();
}
