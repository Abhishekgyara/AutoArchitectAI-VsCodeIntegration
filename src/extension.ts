// // src/extension.ts
// import * as vscode from 'vscode';
// import axios from 'axios';
// import * as fs from 'fs';
// import * as path from 'path';

// interface FileAnalysis {
//     path: string;
//     type: string;
//     lines: number;
//     complexity: number;
//     bugs: string[];
//     quality: number;
// }

// interface ProjectAnalysis {
//     overview: string;
//     techStack: string[];
//     architectureType: string;
//     folderStructure: { [key: string]: any };
//     fileTypes: { [key: string]: number };
//     folderFileCount: { [key: string]: number };
//     complexityScore: number;
//     qualityScore: number;
//     bugRisk: string;
//     isLeetcodeProject: boolean;
//     hasAPIs: boolean;
//     hasClasses: boolean;
//     apiEndpoints: string[];
//     classes: string[];
//     progress: number;
//     status: string;
//     totalFiles: number;
// }

// export function activate(context: vscode.ExtensionContext) {
//     let currentAnalysis: ProjectAnalysis | null = null;

//     // Main analyze command
//     const analyzeCommand = vscode.commands.registerCommand(
//         'autoarchitect-ai.analyzeProject',
//         async () => {
//             await analyzeProject(context, (analysis) => {
//                 currentAnalysis = analysis;
//             });
//         }
//     );

//     // Chat interface command
//     const chatCommand = vscode.commands.registerCommand(
//         'autoarchitect-ai.openChat',
//         async () => {
//             if (!currentAnalysis) {
//                 vscode.window.showWarningMessage('Please run project analysis first');
//                 return;
//             }
//             openChatInterface(currentAnalysis, context);
//         }
//     );

//     // Generate README command
//     const readmeCommand = vscode.commands.registerCommand(
//         'autoarchitect-ai.generateReadme',
//         async () => {
//             if (!currentAnalysis) {
//                 vscode.window.showWarningMessage('Please run project analysis first');
//                 return;
//             }
//             await generateReadme(currentAnalysis);
//         }
//     );

//     // Export PDF command
//     const exportPdfCommand = vscode.commands.registerCommand(
//         'autoarchitect-ai.exportPDF',
//         async () => {
//             if (!currentAnalysis) {
//                 vscode.window.showWarningMessage('Please run project analysis first');
//                 return;
//             }
//             await exportToPDF(currentAnalysis);
//         }
//     );

//     // Generate test cases command
//     const testCasesCommand = vscode.commands.registerCommand(
//         'autoarchitect-ai.generateTests',
//         async () => {
//             if (!currentAnalysis) {
//                 vscode.window.showWarningMessage('Please run project analysis first');
//                 return;
//             }
//             await generateTestCases(currentAnalysis);
//         }
//     );

//     // Generate UML command
//     const umlCommand = vscode.commands.registerCommand(
//         'autoarchitect-ai.generateUML',
//         async () => {
//             if (!currentAnalysis) {
//                 vscode.window.showWarningMessage('Please run project analysis first');
//                 return;
//             }
//             await generateUMLDiagram(currentAnalysis);
//         }
//     );

//     context.subscriptions.push(analyzeCommand, chatCommand, readmeCommand, exportPdfCommand, testCasesCommand, umlCommand);
// }

// async function analyzeProject(context: vscode.ExtensionContext, onComplete: (analysis: ProjectAnalysis) => void) {
//     const folders = vscode.workspace.workspaceFolders;
//     if (!folders) {
//         vscode.window.showErrorMessage('No project folder open');
//         return;
//     }

//     const rootPath = folders[0].uri.fsPath;

//     await vscode.window.withProgress({
//         location: vscode.ProgressLocation.Notification,
//         title: "AutoArchitect AI Analysis",
//         cancellable: false
//     }, async (progress) => {
//         try {
//             // Step 1: Scanning files (10%)
//             progress.report({ message: "Scanning project files...", increment: 10 });
//             const files = await vscode.workspace.findFiles(
//                 '**/*.{ts,tsx,js,jsx,py,java,c,cpp,h,hpp,cs,go,rs,php,html,css,scss,json,yml,yaml,xml,md,ipynb}',
//                 '**/{node_modules,dist,build,.git,coverage,out,target,venv,env,__pycache__}/**'
//             );

//             // Step 2: Analyzing structure (30%)
//             progress.report({ message: "Analyzing project structure...", increment: 20 });
//             const fileAnalyses = await analyzeFiles(files, rootPath);
            
//             // Step 3: Detecting tech stack (50%)
//             progress.report({ message: "Detecting technology stack...", increment: 20 });
//             const techStack = detectTechStack(fileAnalyses);
            
//             // Step 4: Smart detection (65%)
//             progress.report({ message: "Smart analysis: detecting project type...", increment: 15 });
//             const isLeetcodeProject = detectLeetcodeProject(fileAnalyses);
//             const hasAPIs = detectAPIs(fileAnalyses);
//             const hasClasses = detectClasses(fileAnalyses);
            
//             // Step 5: Complexity & quality (80%)
//             progress.report({ message: "Calculating complexity and quality metrics...", increment: 15 });
//             const { complexityScore, qualityScore, bugRisk } = calculateMetrics(fileAnalyses);
            
//             // Step 6: AI Analysis (95%)
//             progress.report({ message: "Generating AI insights...", increment: 15 });
//             const aiAnalysis = await getAIAnalysis(fileAnalyses, techStack, isLeetcodeProject);
            
//             // Step 7: Final compilation (100%)
//             progress.report({ message: "Finalizing analysis...", increment: 5 });
            
//             const analysis: ProjectAnalysis = {
//                 overview: aiAnalysis.overview,
//                 techStack,
//                 architectureType: aiAnalysis.architectureType,
//                 folderStructure: analyzeFolderStructure(files, rootPath),
//                 fileTypes: getFileTypeCount(fileAnalyses),
//                 folderFileCount: getFolderFileCount(files, rootPath),
//                 complexityScore,
//                 qualityScore,
//                 bugRisk,
//                 isLeetcodeProject,
//                 hasAPIs,
//                 hasClasses,
//                 apiEndpoints: hasAPIs ? await extractAPIEndpoints(fileAnalyses) : [],
//                 classes: hasClasses ? extractClasses(fileAnalyses) : [],
//                 progress: 100,
//                 status: 'Complete',
//                 totalFiles: files.length
//             };
            
//             // Show results in webview
//             showAnalysisResults(analysis, context);
//             onComplete(analysis);
            
//             vscode.window.showInformationMessage('Project analysis complete!');
            
//         } catch (error) {
//             vscode.window.showErrorMessage(`Analysis failed: ${error}`);
//         }
//     });
// }

// async function analyzeFiles(files: vscode.Uri[], rootPath: string): Promise<FileAnalysis[]> {
//     const analyses: FileAnalysis[] = [];
    
//     for (const file of files) {
//         try {
//             const content = await fs.promises.readFile(file.fsPath, 'utf-8');
//             const lines = content.split('\n').length;
//             const complexity = calculateComplexity(content);
//             const bugs = detectBugs(content);
//             const quality = calculateQuality(content, lines, complexity);
            
//             analyses.push({
//                 path: file.fsPath.replace(rootPath, ''),
//                 type: path.extname(file.fsPath).slice(1),
//                 lines,
//                 complexity,
//                 bugs,
//                 quality
//             });
//         } catch (error) {
//             console.error(`Error analyzing ${file.fsPath}:`, error);
//         }
//     }
    
//     return analyses;
// }

// function calculateComplexity(content: string): number {
//     let complexity = 0;
    
//     const conditionals = (content.match(/if|else|switch|case|for|while|catch/g) || []).length;
//     complexity += conditionals * 2;
    
//     const functions = (content.match(/function|def|=>|\(.*\)\s*{/g) || []).length;
//     complexity += functions * 3;
    
//     const nesting = (content.match(/{/g) || []).length;
//     complexity += nesting;
    
//     return Math.min(complexity, 100);
// }

// function detectBugs(content: string): string[] {
//     const bugs: string[] = [];
//     const patterns = [
//         { pattern: /console\.log/g, message: 'Debug console.log left in code' },
//         { pattern: /TODO/g, message: 'TODO comment found' },
//         { pattern: /FIXME/g, message: 'FIXME comment found' },
//         { pattern: /eval\(/g, message: 'Use of eval() is dangerous' },
//         { pattern: /var\s+\w+\s*=/g, message: 'Using var instead of let/const' },
//         { pattern: /==/g, message: 'Loose equality (==) used, consider ===' },
//         { pattern: /catch\s*\(\s*\)/g, message: 'Empty catch block' }
//     ];
    
//     patterns.forEach(({ pattern, message }) => {
//         if (pattern.test(content)) {
//             bugs.push(message);
//         }
//     });
    
//     return bugs;
// }

// function calculateQuality(content: string, lines: number, complexity: number): number {
//     let quality = 100;
    
//     if (complexity > 50) quality -= 20;
//     else if (complexity > 30) quality -= 10;
    
//     const commentRatio = (content.match(/\/\/|\/\*|\*\/|#/g) || []).length / lines;
//     if (commentRatio < 0.05) quality -= 10;
//     if (commentRatio > 0.3) quality -= 5;
    
//     const longLines = content.split('\n').filter(line => line.length > 120).length;
//     if (longLines > lines * 0.1) quality -= 10;
    
//     return Math.max(0, Math.min(100, quality));
// }

// function detectTechStack(analyses: FileAnalysis[]): string[] {
//     const techStack = new Set<string>();
//     const extensions = analyses.map(a => a.type);
    
//     if (extensions.includes('ts') || extensions.includes('tsx')) techStack.add('TypeScript');
//     if (extensions.includes('js') || extensions.includes('jsx')) techStack.add('JavaScript');
//     if (extensions.includes('py')) techStack.add('Python');
//     if (extensions.includes('java')) techStack.add('Java');
//     if (extensions.includes('go')) techStack.add('Go');
//     if (extensions.includes('rs')) techStack.add('Rust');
//     if (extensions.includes('cpp') || extensions.includes('hpp')) techStack.add('C++');
//     if (extensions.includes('cs')) techStack.add('C#');
    
//     const hasPackageJson = analyses.some(a => a.path.includes('package.json'));
//     if (hasPackageJson) techStack.add('Node.js');
    
//     const hasRequirementsTxt = analyses.some(a => a.path.includes('requirements.txt'));
//     if (hasRequirementsTxt) techStack.add('Python pip');
    
//     return Array.from(techStack);
// }

// function detectLeetcodeProject(analyses: FileAnalysis[]): boolean {
//     const leetcodeIndicators = [
//         'leetcode', 'problem', 'solution', 'algorithm',
//         'two-sum', 'reverse', 'sort', 'binary', 'dynamic'
//     ];
    
//     const paths = analyses.map(a => a.path.toLowerCase());
    
//     return paths.some(path => 
//         leetcodeIndicators.some(indicator => path.includes(indicator))
//     );
// }

// function detectAPIs(analyses: FileAnalysis[]): boolean {
//     const apiIndicators = ['api', 'route', 'endpoint', 'controller', '@GetMapping', '@PostMapping', 'app.get', 'app.post', 'router.get'];
    
//     for (const analysis of analyses) {
//         try {
//             const content = fs.readFileSync(analysis.path, 'utf-8');
//             if (apiIndicators.some(indicator => content.includes(indicator))) {
//                 return true;
//             }
//         } catch (error) {
//             continue;
//         }
//     }
//     return false;
// }

// function detectClasses(analyses: FileAnalysis[]): boolean {
//     const classIndicators = ['class ', 'interface ', 'abstract class', '@Component', '@Service'];
    
//     for (const analysis of analyses) {
//         try {
//             const content = fs.readFileSync(analysis.path, 'utf-8');
//             if (classIndicators.some(indicator => content.includes(indicator))) {
//                 return true;
//             }
//         } catch (error) {
//             continue;
//         }
//     }
//     return false;
// }

// function calculateMetrics(analyses: FileAnalysis[]): { complexityScore: number; qualityScore: number; bugRisk: string } {
//     const avgComplexity = analyses.reduce((sum, a) => sum + a.complexity, 0) / analyses.length;
//     const avgQuality = analyses.reduce((sum, a) => sum + a.quality, 0) / analyses.length;
//     const totalBugs = analyses.reduce((sum, a) => sum + a.bugs.length, 0);
    
//     const complexityScore = Math.max(0, 100 - avgComplexity);
//     const qualityScore = avgQuality;
    
//     let bugRisk = 'Low';
//     if (totalBugs > 20) bugRisk = 'High';
//     else if (totalBugs > 10) bugRisk = 'Medium';
    
//     return { complexityScore, qualityScore, bugRisk };
// }

// function getFileTypeCount(analyses: FileAnalysis[]): { [key: string]: number } {
//     const counts: { [key: string]: number } = {};
//     analyses.forEach(a => {
//         counts[a.type] = (counts[a.type] || 0) + 1;
//     });
//     return counts;
// }

// function getFolderFileCount(files: vscode.Uri[], rootPath: string): { [key: string]: number } {
//     const counts: { [key: string]: number } = {};
    
//     files.forEach(file => {
//         const relativePath = file.fsPath.replace(rootPath, '');
//         const parts = relativePath.split(path.sep);
//         if (parts.length > 1) {
//             const folder = parts[1];
//             counts[folder] = (counts[folder] || 0) + 1;
//         }
//     });
    
//     return counts;
// }

// function analyzeFolderStructure(files: vscode.Uri[], rootPath: string): { [key: string]: any } {
//     const structure: { [key: string]: any } = {};
    
//     files.forEach(file => {
//         const relativePath = file.fsPath.replace(rootPath, '');
//         const parts = relativePath.split(path.sep).filter(p => p);
        
//         let current = structure;
//         for (let i = 0; i < parts.length; i++) {
//             if (!current[parts[i]]) {
//                 current[parts[i]] = i === parts.length - 1 ? 'file' : {};
//             }
//             current = current[parts[i]];
//         }
//     });
    
//     return structure;
// }

// async function extractAPIEndpoints(analyses: FileAnalysis[]): Promise<string[]> {
//     const endpoints: string[] = [];
//     const patterns = [
//         /@(?:Get|Post|Put|Delete|Patch)Mapping\(["']([^"']+)["']\)/g,
//         /app\.(?:get|post|put|delete)\(["']([^"']+)["']/g,
//         /router\.(?:get|post|put|delete)\(["']([^"']+)["']/g,
//         /@app\.route\(["']([^"']+)["']/g
//     ];
    
//     for (const analysis of analyses) {
//         try {
//             const content = await fs.promises.readFile(analysis.path, 'utf-8');
//             for (const pattern of patterns) {
//                 let match;
//                 while ((match = pattern.exec(content)) !== null) {
//                     endpoints.push(match[1]);
//                 }
//             }
//         } catch (error) {
//             continue;
//         }
//     }
    
//     return [...new Set(endpoints)];
// }

// function extractClasses(analyses: FileAnalysis[]): string[] {
//     const classes: string[] = [];
//     const patterns = [
//         /class\s+(\w+)/g,
//         /interface\s+(\w+)/g,
//         /@Component\s+class\s+(\w+)/g
//     ];
    
//     for (const analysis of analyses) {
//         try {
//             const content = fs.readFileSync(analysis.path, 'utf-8');
//             for (const pattern of patterns) {
//                 let match;
//                 while ((match = pattern.exec(content)) !== null) {
//                     classes.push(match[1]);
//                 }
//             }
//         } catch (error) {
//             continue;
//         }
//     }
    
//     return [...new Set(classes)];
// }

// async function getAIAnalysis(analyses: FileAnalysis[], techStack: string[], isLeetcode: boolean): Promise<{ overview: string; architectureType: string }> {
//     const prompt = isLeetcode 
//         ? `This appears to be a LeetCode/algorithm practice project using ${techStack.join(', ')}. Provide a brief overview focusing on problem-solving patterns and algorithmic approaches.`
//         : `Analyze this software project using ${techStack.join(', ')}. Provide: 1) Project overview (2-3 sentences), 2) Architecture type (MVC, Microservices, Layered, etc.)`;
    
//     try {
//         const response = await axios.post('http://localhost:11434/api/generate', {
//             model: 'tinyllama',
//             prompt: prompt,
//             stream: false,
//             options: {
//                 num_predict: 200
//             }
//         });
        
//         const text = response.data.response;
//         const lines = text.split('\n');
//         const overview = lines.find((l: string) => l.includes('overview') || l.includes('Overview')) || text.substring(0, 200);
//         const architectureType = lines.find((l: string) => l.includes('architecture')) || 'Not specified';
        
//         return { overview, architectureType };
//     } catch (error) {
//         return {
//             overview: `Project using ${techStack.join(', ')}. ${isLeetcode ? 'Focus on algorithmic solutions.' : 'Standard application structure.'}`,
//             architectureType: 'Standard'
//         };
//     }
// }

// function showAnalysisResults(analysis: ProjectAnalysis, context: vscode.ExtensionContext) {
//     const panel = vscode.window.createWebviewPanel(
//         'autoArchitectAI',
//         'AutoArchitect AI - Project Analysis',
//         vscode.ViewColumn.One,
//         {
//             enableScripts: true,
//             retainContextWhenHidden: true
//         }
//     );
    
//     panel.webview.html = getAnalysisHTML(analysis);
    
//     panel.webview.onDidReceiveMessage(async (message: { command: string }) => {
//         switch (message.command) {
//             case 'exportPDF':
//                 await exportToPDF(analysis);
//                 break;
//             case 'generateUML':
//                 await generateUMLDiagram(analysis);
//                 break;
//             case 'generateTests':
//                 await generateTestCases(analysis);
//                 break;
//             case 'generateReadme':
//                 await generateReadme(analysis);
//                 break;
//             case 'openChat':
//                 openChatInterface(analysis, context);
//                 break;
//         }
//     });
// }

// function getAnalysisHTML(analysis: ProjectAnalysis): string {
//     return `
// <!DOCTYPE html>
// <html>
// <head>
//     <meta charset="UTF-8">
//     <meta name="viewport" content="width=device-width, initial-scale=1.0">
//     <title>AutoArchitect AI Analysis</title>
//     <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
//     <script src="https://cdn.jsdelivr.net/npm/mermaid/dist/mermaid.min.js"></script>
//     <style>
//         * { margin: 0; padding: 0; box-sizing: border-box; }
//         body {
//             font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
//             background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
//             padding: 20px;
//         }
//         .container {
//             max-width: 1400px;
//             margin: 0 auto;
//             background: white;
//             border-radius: 20px;
//             overflow: hidden;
//             box-shadow: 0 20px 60px rgba(0,0,0,0.3);
//         }
//         .header {
//             background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
//             color: white;
//             padding: 40px;
//             text-align: center;
//         }
//         .header h1 { font-size: 2.5em; margin-bottom: 10px; }
//         .stats-grid {
//             display: grid;
//             grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
//             gap: 20px;
//             padding: 40px;
//             background: #f8f9fa;
//         }
//         .stat-card {
//             background: white;
//             padding: 20px;
//             border-radius: 15px;
//             box-shadow: 0 2px 10px rgba(0,0,0,0.1);
//         }
//         .stat-card h3 { color: #667eea; margin-bottom: 15px; }
//         .stat-value { font-size: 2em; font-weight: bold; color: #333; }
//         .score-badge {
//             display: inline-block;
//             padding: 5px 15px;
//             border-radius: 20px;
//             font-weight: bold;
//             margin-top: 10px;
//         }
//         .score-good { background: #4CAF50; color: white; }
//         .score-medium { background: #ff9800; color: white; }
//         .score-bad { background: #f44336; color: white; }
//         .charts-container {
//             display: grid;
//             grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
//             gap: 30px;
//             padding: 40px;
//         }
//         .chart-card {
//             background: white;
//             padding: 20px;
//             border-radius: 15px;
//             box-shadow: 0 2px 10px rgba(0,0,0,0.1);
//         }
//         canvas { max-height: 300px; }
//         .button-group {
//             display: flex;
//             gap: 10px;
//             flex-wrap: wrap;
//             padding: 20px 40px;
//             background: #f8f9fa;
//             border-top: 1px solid #e0e0e0;
//         }
//         .btn {
//             padding: 10px 20px;
//             border: none;
//             border-radius: 8px;
//             cursor: pointer;
//             font-size: 14px;
//             font-weight: bold;
//             transition: all 0.3s ease;
//         }
//         .btn-primary { background: #667eea; color: white; }
//         .btn-primary:hover { background: #5a67d8; transform: translateY(-2px); }
//         .btn-success { background: #4CAF50; color: white; }
//         .tech-badge {
//             display: inline-block;
//             background: #667eea;
//             color: white;
//             padding: 5px 12px;
//             border-radius: 20px;
//             margin: 5px;
//             font-size: 0.9em;
//         }
//         .mermaid { background: white; padding: 20px; margin: 20px; border-radius: 15px; }
//     </style>
// </head>
// <body>
//     <div class="container" id="report-content">
//         <div class="header">
//             <h1>🏗️ AutoArchitect AI Analysis</h1>
//             <p>Comprehensive project architecture analysis powered by AI</p>
//         </div>
        
//         <div class="stats-grid">
//             <div class="stat-card">
//                 <h3>📊 Complexity Score</h3>
//                 <div class="stat-value">${analysis.complexityScore.toFixed(1)}/100</div>
//                 <span class="score-badge ${analysis.complexityScore > 70 ? 'score-good' : analysis.complexityScore > 40 ? 'score-medium' : 'score-bad'}">
//                     ${analysis.complexityScore > 70 ? 'Low Complexity' : analysis.complexityScore > 40 ? 'Medium Complexity' : 'High Complexity'}
//                 </span>
//             </div>
            
//             <div class="stat-card">
//                 <h3>⭐ Quality Score</h3>
//                 <div class="stat-value">${analysis.qualityScore.toFixed(1)}/100</div>
//                 <span class="score-badge ${analysis.qualityScore > 70 ? 'score-good' : analysis.qualityScore > 40 ? 'score-medium' : 'score-bad'}">
//                     ${analysis.qualityScore > 70 ? 'Excellent' : analysis.qualityScore > 40 ? 'Needs Improvement' : 'Poor Quality'}
//                 </span>
//             </div>
            
//             <div class="stat-card">
//                 <h3>🐛 Bug Risk</h3>
//                 <div class="stat-value">${analysis.bugRisk}</div>
//                 <span class="score-badge ${analysis.bugRisk === 'Low' ? 'score-good' : analysis.bugRisk === 'Medium' ? 'score-medium' : 'score-bad'}">
//                     ${analysis.bugRisk} Risk
//                 </span>
//             </div>
            
//             <div class="stat-card">
//                 <h3>📁 Total Files</h3>
//                 <div class="stat-value">${analysis.totalFiles}</div>
//                 <p>files analyzed</p>
//             </div>
//         </div>
        
//         <div class="charts-container">
//             <div class="chart-card">
//                 <h3>📊 File Types Distribution</h3>
//                 <canvas id="fileTypeChart"></canvas>
//             </div>
            
//             <div class="chart-card">
//                 <h3>📁 Folder-wise File Count</h3>
//                 <canvas id="folderChart"></canvas>
//             </div>
//         </div>
        
//         <div class="mermaid">
//             <h3>🏛️ Architecture Diagram</h3>
//             ${getArchitectureDiagram(analysis)}
//         </div>
        
//         <div class="charts-container">
//             <div class="chart-card">
//                 <h3>📝 Project Overview</h3>
//                 <p>${analysis.overview}</p>
//                 <br>
//                 <h4>🛠️ Technology Stack:</h4>
//                 ${analysis.techStack.map(tech => `<span class="tech-badge">${tech}</span>`).join('')}
//                 <br><br>
//                 <h4>🏗️ Architecture Type:</h4>
//                 <p>${analysis.architectureType}</p>
//                 ${analysis.isLeetcodeProject ? '<p><strong>⚠️ Note:</strong> This appears to be a LeetCode/algorithm practice project.</p>' : ''}
//             </div>
            
//             <div class="chart-card">
//                 <h3>💡 Recommendations</h3>
//                 ${getRecommendations(analysis)}
//             </div>
//         </div>
//     </div>
    
//     <div class="button-group">
//         <button class="btn btn-primary" onclick="exportAsPDF()">📄 Export as PDF</button>
//         <button class="btn btn-primary" onclick="generateUML()">📐 Generate UML Diagram</button>
//         <button class="btn btn-success" onclick="generateTests()">🧪 Generate Test Cases</button>
//         <button class="btn btn-success" onclick="generateReadme()">📖 Generate README</button>
//         <button class="btn btn-primary" onclick="openChat()">💬 Open AI Chat</button>
//     </div>
    
//     <script>
//         mermaid.initialize({ startOnLoad: true, theme: 'default' });
        
//         const fileTypeCtx = document.getElementById('fileTypeChart').getContext('2d');
//         new Chart(fileTypeCtx, {
//             type: 'bar',
//             data: {
//                 labels: ${JSON.stringify(Object.keys(analysis.fileTypes))},
//                 datasets: [{
//                     label: 'Number of Files',
//                     data: ${JSON.stringify(Object.values(analysis.fileTypes))},
//                     backgroundColor: 'rgba(102, 126, 234, 0.6)',
//                     borderColor: 'rgba(102, 126, 234, 1)',
//                     borderWidth: 1
//                 }]
//             },
//             options: { responsive: true, scales: { y: { beginAtZero: true } } }
//         });
        
//         const folderCtx = document.getElementById('folderChart').getContext('2d');
//         new Chart(folderCtx, {
//             type: 'bar',
//             data: {
//                 labels: ${JSON.stringify(Object.keys(analysis.folderFileCount))},
//                 datasets: [{
//                     label: 'Files per Folder',
//                     data: ${JSON.stringify(Object.values(analysis.folderFileCount))},
//                     backgroundColor: 'rgba(75, 192, 192, 0.6)',
//                     borderColor: 'rgba(75, 192, 192, 1)',
//                     borderWidth: 1
//                 }]
//             },
//             options: { responsive: true, scales: { y: { beginAtZero: true } } }
//         });
        
//         const vscode = acquireVsCodeApi();
//         function exportAsPDF() { vscode.postMessage({ command: 'exportPDF' }); }
//         function generateUML() { vscode.postMessage({ command: 'generateUML' }); }
//         function generateTests() { vscode.postMessage({ command: 'generateTests' }); }
//         function generateReadme() { vscode.postMessage({ command: 'generateReadme' }); }
//         function openChat() { vscode.postMessage({ command: 'openChat' }); }
//     </script>
// </body>
// </html>
//     `;
// }

// function getArchitectureDiagram(analysis: ProjectAnalysis): string {
//     if (analysis.isLeetcodeProject) {
//         return `graph TB
//     A[Problem Statement] --> B[Algorithm Selection]
//     B --> C[Solution Implementation]
//     C --> D[Test Cases]
//     D --> E{All Tests Pass?}
//     E -->|Yes| F[Submit Solution]
//     E -->|No| B`;
//     }
    
//     return `graph TB
//     UI[User Interface] --> Controller[Controller]
//     Controller --> Service[Service Layer]
//     Service --> Repository[Repository]
//     Repository --> DB[(Database)]`;
// }

// function getRecommendations(analysis: ProjectAnalysis): string {
//     let recommendations = '<ul>';
    
//     if (analysis.complexityScore < 50) {
//         recommendations += '<li>⚠️ High complexity detected. Consider breaking down complex functions.</li>';
//     }
    
//     if (analysis.qualityScore < 60) {
//         recommendations += '<li>📝 Code quality needs improvement. Add more comments.</li>';
//     }
    
//     if (analysis.bugRisk === 'High') {
//         recommendations += '<li>🐛 High bug risk detected. Implement comprehensive testing.</li>';
//     }
    
//     recommendations += '<li>🔧 Set up continuous integration for automated testing.</li>';
//     recommendations += '</ul>';
    
//     return recommendations;
// }

// async function generateReadme(analysis: ProjectAnalysis) {
//     const content = `# Project Analysis Report

// ## Overview
// ${analysis.overview}

// ## Technology Stack
// ${analysis.techStack.map(tech => `- ${tech}`).join('\n')}

// ## Architecture
// **Type:** ${analysis.architectureType}

// ## Metrics
// - **Complexity Score:** ${analysis.complexityScore.toFixed(1)}/100
// - **Quality Score:** ${analysis.qualityScore.toFixed(1)}/100
// - **Bug Risk:** ${analysis.bugRisk}
// - **Total Files:** ${analysis.totalFiles}

// ## File Statistics
// | Type | Count |
// |------|-------|
// ${Object.entries(analysis.fileTypes).map(([type, count]) => `| ${type} | ${count} |`).join('\n')}

// ## Recommendations
// ${getRecommendations(analysis).replace(/<[^>]*>/g, '\n- ').replace('ul', '').replace('/ul', '')}

// ---
// *Generated by AutoArchitect AI*
// `;
    
//     const folders = vscode.workspace.workspaceFolders;
//     if (folders) {
//         const readmePath = path.join(folders[0].uri.fsPath, 'AUTOARCHITECT_README.md');
//         await fs.promises.writeFile(readmePath, content);
//         vscode.window.showInformationMessage(`README generated at ${readmePath}`);
//     }
// }

// async function exportToPDF(analysis: ProjectAnalysis) {
//     vscode.window.showInformationMessage('Please use the "Export as PDF" button in the analysis view to generate PDF.');
// }

// async function generateUMLDiagram(analysis: ProjectAnalysis) {
//     const umlContent = getUMLContent(analysis);
    
//     const panel = vscode.window.createWebviewPanel(
//         'umlDiagram',
//         'UML Diagram',
//         vscode.ViewColumn.Beside,
//         { enableScripts: true }
//     );
    
//     panel.webview.html = `
//     <!DOCTYPE html>
//     <html>
//     <head>
//         <script src="https://cdn.jsdelivr.net/npm/mermaid/dist/mermaid.min.js"></script>
//         <style>
//             body { background: white; padding: 20px; }
//             .mermaid { text-align: center; }
//         </style>
//     </head>
//     <body>
//         <div class="mermaid">
//             ${umlContent}
//         </div>
//         <script>
//             mermaid.initialize({ startOnLoad: true, theme: 'default' });
//         </script>
//     </body>
//     </html>
//     `;
// }

// function getUMLContent(analysis: ProjectAnalysis): string {
//     if (analysis.isLeetcodeProject) {
//         return `classDiagram
//     class Solution {
//         +solve(input: any): any
//         -helperFunction(data: any): any
//     }
//     class TestCase {
//         +input: any
//         +expectedOutput: any
//         +runTest(): boolean
//     }
//     Solution --> TestCase`;
//     }
    
//     return `classDiagram
//     class Controller {
//         +handleRequest()
//         -validateInput()
//         +sendResponse()
//     }
//     class Service {
//         +processData()
//         +businessLogic()
//     }
//     class Repository {
//         +find()
//         +save()
//         +delete()
//     }
//     Controller --> Service
//     Service --> Repository`;
// }

// async function generateTestCases(analysis: ProjectAnalysis) {
//     let testContent = '';
    
//     if (analysis.isLeetcodeProject) {
//         testContent = `// Generated test cases for algorithmic solutions
// describe('Algorithm Tests', () => {
//     test('should handle basic cases', () => {
//         // TODO: Add specific test cases based on your solutions
//         expect(true).toBe(true);
//     });
    
//     test('should handle edge cases', () => {
//         // TODO: Add edge case tests
//         expect(true).toBe(true);
//     });
// });
// `;
//     } else {
//         testContent = `// Generated unit tests
// describe('Application Tests', () => {
//     test('should initialize correctly', () => {
//         expect(true).toBe(true);
//     });
    
//     test('should handle main functionality', () => {
//         expect(true).toBe(true);
//     });
// });
// `;
//     }
    
//     const folders = vscode.workspace.workspaceFolders;
//     if (folders) {
//         const testPath = path.join(folders[0].uri.fsPath, 'generated-tests.test.js');
//         await fs.promises.writeFile(testPath, testContent);
//         vscode.window.showInformationMessage(`Test cases generated at ${testPath}`);
//     }
// }
// function openChatInterface(analysis: ProjectAnalysis, context: vscode.ExtensionContext) {
//     const panel = vscode.window.createWebviewPanel(
//         'aiChat',
//         'AI Chat Assistant - Accurate Mode',
//         vscode.ViewColumn.Beside,
//         {
//             enableScripts: true,
//             retainContextWhenHidden: true
//         }
//     );
    
//     panel.webview.html = getAccurateChatHTML(analysis);
    
//     panel.webview.onDidReceiveMessage(async (message: { command: string; question: string }) => {
//         if (message.command === 'askQuestion') {
//             const answer = await getAccurateResponse(message.question, analysis);
//             panel.webview.postMessage({ command: 'answer', answer });
//         }
//     });
// }

// function getAccurateChatHTML(analysis: ProjectAnalysis): string {
//     return `
//     <!DOCTYPE html>
//     <html>
//     <head>
//         <style>
//             body {
//                 font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
//                 margin: 0;
//                 padding: 20px;
//                 background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
//                 height: 100vh;
//             }
//             .chat-container {
//                 max-width: 900px;
//                 margin: 0 auto;
//                 background: white;
//                 border-radius: 20px;
//                 overflow: hidden;
//                 box-shadow: 0 20px 60px rgba(0,0,0,0.3);
//                 height: 85vh;
//                 display: flex;
//                 flex-direction: column;
//             }
//             .chat-header {
//                 background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
//                 color: white;
//                 padding: 20px;
//                 text-align: center;
//             }
//             .chat-header h2 { margin: 0; }
//             .chat-header small { opacity: 0.9; }
//             .chat-messages {
//                 flex: 1;
//                 overflow-y: auto;
//                 padding: 20px;
//                 background: #f8f9fa;
//             }
//             .message {
//                 margin-bottom: 15px;
//                 animation: slideIn 0.3s ease;
//             }
//             @keyframes slideIn {
//                 from { opacity: 0; transform: translateY(10px); }
//                 to { opacity: 1; transform: translateY(0); }
//             }
//             .user-message { text-align: right; }
//             .user-message .message-content {
//                 background: #667eea;
//                 color: white;
//                 display: inline-block;
//                 padding: 10px 15px;
//                 border-radius: 20px;
//                 max-width: 70%;
//             }
//             .ai-message .message-content {
//                 background: white;
//                 color: #333;
//                 display: inline-block;
//                 padding: 10px 15px;
//                 border-radius: 20px;
//                 max-width: 80%;
//                 box-shadow: 0 2px 5px rgba(0,0,0,0.1);
//             }
//             .file-list {
//                 background: #f0f0f0;
//                 padding: 10px;
//                 border-radius: 10px;
//                 margin: 10px 0;
//                 font-family: 'Courier New', monospace;
//                 font-size: 12px;
//             }
//             .command-suggestions {
//                 display: flex;
//                 flex-wrap: wrap;
//                 gap: 8px;
//                 padding: 10px;
//                 background: #f0f0f0;
//                 border-top: 1px solid #e0e0e0;
//             }
//             .suggestion-chip {
//                 background: #e0e0e0;
//                 padding: 5px 12px;
//                 border-radius: 15px;
//                 cursor: pointer;
//                 font-size: 12px;
//                 transition: background 0.2s;
//             }
//             .suggestion-chip:hover {
//                 background: #667eea;
//                 color: white;
//             }
//             .chat-input-container {
//                 padding: 20px;
//                 background: white;
//                 border-top: 1px solid #e0e0e0;
//                 display: flex;
//                 gap: 10px;
//             }
//             .chat-input {
//                 flex: 1;
//                 padding: 10px;
//                 border: 1px solid #ddd;
//                 border-radius: 10px;
//                 font-size: 14px;
//             }
//             .send-button {
//                 background: #667eea;
//                 color: white;
//                 border: none;
//                 padding: 10px 20px;
//                 border-radius: 10px;
//                 cursor: pointer;
//                 font-weight: bold;
//             }
//             .send-button:hover { background: #5a67d8; }
//             .typing { opacity: 0.7; font-style: italic; }
//         </style>
//     </head>
//     <body>
//         <div class="chat-container">
//             <div class="chat-header">
//                 <h2>💬 Project Assistant (Copilot Mode)</h2>
//                 <small>Accurate answers based on actual file system</small>
//             </div>
//             <div class="chat-messages" id="chatMessages">
//                 <div class="message ai-message">
//                     <div class="message-content">
//                         <strong>✅ Accurate Mode Active</strong><br><br>
//                         I can answer questions about:<br>
//                         • File counts in specific folders<br>
//                         • File types and extensions<br>
//                         • Code quality metrics<br>
//                         • Bug detection results<br>
//                         • Project structure<br><br>
//                         <strong>Try asking:</strong><br>
//                         "How many files in frontend?"<br>
//                         "List all Python files"<br>
//                         "Show me the project structure"
//                     </div>
//                 </div>
//             </div>
//             <div class="command-suggestions">
//                 <div class="suggestion-chip" onclick="insertQuestion('How many files are in frontend?')">📁 Frontend files</div>
//                 <div class="suggestion-chip" onclick="insertQuestion('How many files are in backend?')">🗄️ Backend files</div>
//                 <div class="suggestion-chip" onclick="insertQuestion('List all HTML files')">📄 HTML files</div>
//                 <div class="suggestion-chip" onclick="insertQuestion('Show project structure')">🏗️ Structure</div>
//                 <div class="suggestion-chip" onclick="insertQuestion('What is the code quality score?')">⭐ Quality score</div>
//                 <div class="suggestion-chip" onclick="insertQuestion('Any bugs found?')">🐛 Bug report</div>
//             </div>
//             <div class="chat-input-container">
//                 <input type="text" class="chat-input" id="chatInput" placeholder="Ask anything about your project...">
//                 <button class="send-button" onclick="sendMessage()">Send</button>
//             </div>
//         </div>
        
//         <script>
//             const vscode = acquireVsCodeApi();
            
//             function insertQuestion(question) {
//                 document.getElementById('chatInput').value = question;
//                 sendMessage();
//             }
            
//             function sendMessage() {
//                 const input = document.getElementById('chatInput');
//                 const message = input.value.trim();
//                 if (!message) return;
                
//                 const messagesDiv = document.getElementById('chatMessages');
//                 const userMessageDiv = document.createElement('div');
//                 userMessageDiv.className = 'message user-message';
//                 userMessageDiv.innerHTML = '<div class="message-content">' + escapeHtml(message) + '</div>';
//                 messagesDiv.appendChild(userMessageDiv);
//                 input.value = '';
//                 messagesDiv.scrollTop = messagesDiv.scrollHeight;
                
//                 // Add typing indicator
//                 const typingDiv = document.createElement('div');
//                 typingDiv.className = 'message ai-message';
//                 typingDiv.id = 'typingIndicator';
//                 typingDiv.innerHTML = '<div class="message-content typing">🔍 Analyzing...</div>';
//                 messagesDiv.appendChild(typingDiv);
//                 messagesDiv.scrollTop = messagesDiv.scrollHeight;
                
//                 vscode.postMessage({ command: 'askQuestion', question: message });
//             }
            
//             function escapeHtml(text) {
//                 const div = document.createElement('div');
//                 div.textContent = text;
//                 return div.innerHTML;
//             }
            
//             window.addEventListener('message', event => {
//                 if (event.data.command === 'answer') {
//                     const typingIndicator = document.getElementById('typingIndicator');
//                     if (typingIndicator) typingIndicator.remove();
                    
//                     const messagesDiv = document.getElementById('chatMessages');
//                     const aiMessageDiv = document.createElement('div');
//                     aiMessageDiv.className = 'message ai-message';
//                     aiMessageDiv.innerHTML = '<div class="message-content">' + event.data.answer.replace(/\\n/g, '<br>') + '</div>';
//                     messagesDiv.appendChild(aiMessageDiv);
//                     messagesDiv.scrollTop = messagesDiv.scrollHeight;
//                 }
//             });
            
//             document.getElementById('chatInput').addEventListener('keypress', (e) => {
//                 if (e.key === 'Enter') sendMessage();
//             });
//         </script>
//     </body>
//     </html>
//     `;
// }

// async function getAccurateResponse(question: string, analysis: ProjectAnalysis): Promise<string> {
//     const folders = vscode.workspace.workspaceFolders;
//     if (!folders) return "No project folder open";
    
//     const rootPath = folders[0].uri.fsPath;
//     const questionLower = question.toLowerCase();
    
//     // Get all files
//     const allFiles = await vscode.workspace.findFiles(
//     '**/*', 
//     '{**/node_modules/**,**/.git/**,**/dist/**,**/build/**}'
// );
//     const relativeFiles = allFiles.map(f => f.fsPath.replace(rootPath, '').replace(/^[/\\]/, ''));
    
//     // Helper to get files in a specific folder
//     async function getFilesInFolder(folderName: string): Promise<string[]> {
//         const folderPattern = `**/${folderName}/**/*`;
//         const files = await vscode.workspace.findFiles(folderPattern, '**/node_modules/**');
//         return files.map(f => f.fsPath.replace(rootPath, '').replace(/^[/\\]/, ''));
//     }
    
//     // Question 1: How many files in X folder?
//     const folderMatch = questionLower.match(/(?:how many|count|list|show).*files?.*?(?:in|from)\s+(\w+)/);
//     if (folderMatch) {
//         const folderName = folderMatch[1];
//         const files = await getFilesInFolder(folderName);
        
//         if (files.length === 0) {
//             // Check if folder exists but has no files
//             const allFolders = [...new Set(relativeFiles.map(f => f.split(/[/\\]/)[0]).filter(Boolean))];
//             if (allFolders.includes(folderName)) {
//                 return `📁 The '${folderName}' folder exists but contains no files (maybe empty or only subfolders).`;
//             } else {
//                 return `❌ Folder '${folderName}' not found. Available folders: ${allFolders.join(', ')}`;
//             }
//         }
        
//         const fileList = files.map(f => `  • ${f}`).join('\n');
//         return `📁 **${folderName}** folder contains **${files.length}** files:\n\n${fileList}`;
//     }
    
//     // Question 2: List all files of a specific type
//     const typeMatch = questionLower.match(/(?:list|show).*?(\w+)\s*files?/);
//     if (typeMatch && ['html', 'css', 'js', 'py', 'ts', 'json', 'md'].includes(typeMatch[1])) {
//         const ext = typeMatch[1];
//         const typeFiles = relativeFiles.filter(f => f.endsWith(`.${ext}`));
        
//         if (typeFiles.length === 0) {
//             return `❌ No .${ext} files found in the project.`;
//         }
        
//         const fileList = typeFiles.map(f => `  • ${f}`).join('\n');
//         return `📄 Found **${typeFiles.length}** .${ext} files:\n\n${fileList}`;
//     }
    
//     // Question 3: Show project structure
//     if (questionLower.includes('structure') || questionLower.includes('tree')) {
//         const folders_only = [...new Set(relativeFiles.map(f => {
//             const parts = f.split(/[/\\]/);
//             return parts[0];
//         }).filter(Boolean))];
        
//         let structure = `📁 **Project Structure** (${relativeFiles.length} total files)\n\n`;
//         for (const folder of folders_only) {
//             const count = relativeFiles.filter(f => f.startsWith(folder)).length;
//             structure += `📂 ${folder}/ (${count} files)\n`;
            
//             // Show subfolders for frontend/backend if they exist
//             const subFiles = relativeFiles.filter(f => f.startsWith(folder));
//             const subFolders = [...new Set(subFiles.map(f => {
//                 const parts = f.split(/[/\\]/);
//                 return parts.length > 1 ? parts[1] : null;
//             }).filter(Boolean))];
            
//             for (const sub of subFolders.slice(0, 5)) {
//                 const subCount = subFiles.filter(f => f.includes(`/${sub}/`) || f.includes(`\\${sub}\\`)).length;
//                 structure += `  📂 ${sub}/ (${subCount} files)\n`;
//             }
//             if (subFolders.length > 5) structure += `  ... and ${subFolders.length - 5} more folders\n`;
//             structure += '\n';
//         }
//         return structure;
//     }
    
//     // Question 4: Quality score
//     if (questionLower.includes('quality') || questionLower.includes('score')) {
//         return `⭐ **Code Quality Score**: ${analysis.qualityScore.toFixed(1)}/100\n\n` +
//                `📊 **Interpretation**: ${analysis.qualityScore >= 80 ? 'Excellent! Code is well-written.' : 
//                                          analysis.qualityScore >= 60 ? 'Good, but room for improvement.' : 
//                                          'Needs significant improvement.'}\n\n` +
//                `🔍 **Metrics considered**: Comment density, code complexity, line length, and best practices.`;
//     }
    
//     // Question 5: Bug report
//     if (questionLower.includes('bug') || questionLower.includes('issue') || questionLower.includes('problem')) {
//         // Scan for actual bugs in code
//         const buggyFiles: string[] = [];
//         for (const file of allFiles.slice(0, 20)) { // Limit to first 20 files for performance
//             try {
//                 const content = await fs.promises.readFile(file.fsPath, 'utf-8');
//                 if (content.includes('console.log') || content.includes('TODO') || content.includes('FIXME') || content.includes('debugger')) {
//                     buggyFiles.push(file.fsPath.replace(rootPath, ''));
//                 }
//             } catch (e) {}
//         }
        
//         if (buggyFiles.length > 0) {
//             const bugList = buggyFiles.map(f => `  • ${f}`).join('\n');
//             return `🐛 **Bug Risk Level**: ${analysis.bugRisk}\n\n` +
//                    `⚠️ **Potential issues found in**:\n${bugList}\n\n` +
//                    `💡 **Suggestions**: Remove debug statements, resolve TODOs, and add error handling.`;
//         }
        
//         return `✅ **Bug Risk Level**: ${analysis.bugRisk}\n\n` +
//                `No obvious debug statements or TODOs found in scanned files. Code looks clean!`;
//     }
    
//     // Question 6: File type distribution
//     if (questionLower.includes('file type') || questionLower.includes('extension')) {
//         const typeCount: {[key: string]: number} = {};
//         for (const file of relativeFiles) {
//             const ext = file.split('.').pop() || 'unknown';
//             typeCount[ext] = (typeCount[ext] || 0) + 1;
//         }
        
//         let response = `📊 **File Type Distribution** (${relativeFiles.length} total files)\n\n`;
//         const sorted = Object.entries(typeCount).sort((a, b) => b[1] - a[1]);
//         for (const [ext, count] of sorted.slice(0, 10)) {
//             const percentage = ((count / relativeFiles.length) * 100).toFixed(1);
//             response += `  • .${ext}: ${count} files (${percentage}%)\n`;
//         }
//         return response;
//     }
    
//     // Question 7: List all files in root
//     if (questionLower.includes('all files') || (questionLower.includes('list') && questionLower.includes('files'))) {
//         const rootFiles = relativeFiles.filter(f => !f.includes('/') && !f.includes('\\'));
//         if (rootFiles.length === 0) {
//             return `No files found in root directory. All files are organized in folders.`;
//         }
//         const fileList = rootFiles.map(f => `  • ${f}`).join('\n');
//         return `📄 **Root directory files** (${rootFiles.length} files):\n\n${fileList}`;
//     }
    
//     // Default: Use AI only for analysis/opinion questions
//     const aiPrompt = `Based on this project data, answer: "${question}"

// Project Data:
// - Name: ${folders[0].name}
// - Tech Stack: ${analysis.techStack.join(', ')}
// - Total Files: ${relativeFiles.length}
// - Quality Score: ${analysis.qualityScore}/100
// - Complexity Score: ${analysis.complexityScore}/100
// - Bug Risk: ${analysis.bugRisk}
// - Top 10 files: ${relativeFiles.slice(0, 10).join(', ')}

// If asking for opinions or suggestions, provide helpful advice. 
// If asking for factual data not available, say "I don't have that specific information, but I can tell you about the project metrics above."
// Keep response under 100 words.`;
    
//     try {
//         const response = await axios.post('http://localhost:11434/api/generate', {
//             model: 'tinyllama',
//             prompt: aiPrompt,
//             stream: false,
//             options: { num_predict: 200, temperature: 0.5 }
//         });
//         return response.data.response;
//     } catch (error) {
//         return `I can help with questions about your project! Try asking:\n\n` +
//                `• "How many files in frontend?"\n` +
//                `• "Show project structure"\n` +
//                `• "What is the quality score?"\n` +
//                `• "List all HTML files"\n` +
//                `• "Any bugs found?"\n\n` +
//                `Your project has ${relativeFiles.length} files with ${analysis.techStack.length} technologies.`;
//     }
// }

// function getChatHTML(analysis: ProjectAnalysis): string {
//     return `
//     <!DOCTYPE html>
//     <html>
//     <head>
//         <style>
//             body {
//                 font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
//                 margin: 0;
//                 padding: 20px;
//                 background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
//                 height: 100vh;
//             }
//             .chat-container {
//                 max-width: 800px;
//                 margin: 0 auto;
//                 background: white;
//                 border-radius: 20px;
//                 overflow: hidden;
//                 box-shadow: 0 20px 60px rgba(0,0,0,0.3);
//                 height: 80vh;
//                 display: flex;
//                 flex-direction: column;
//             }
//             .chat-header {
//                 background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
//                 color: white;
//                 padding: 20px;
//                 text-align: center;
//             }
//             .chat-messages {
//                 flex: 1;
//                 overflow-y: auto;
//                 padding: 20px;
//                 background: #f8f9fa;
//             }
//             .message {
//                 margin-bottom: 15px;
//             }
//             .user-message {
//                 text-align: right;
//             }
//             .user-message .message-content {
//                 background: #667eea;
//                 color: white;
//                 display: inline-block;
//                 padding: 10px 15px;
//                 border-radius: 20px;
//                 max-width: 70%;
//             }
//             .ai-message .message-content {
//                 background: white;
//                 color: #333;
//                 display: inline-block;
//                 padding: 10px 15px;
//                 border-radius: 20px;
//                 max-width: 70%;
//                 box-shadow: 0 2px 5px rgba(0,0,0,0.1);
//             }
//             .chat-input-container {
//                 padding: 20px;
//                 background: white;
//                 border-top: 1px solid #e0e0e0;
//                 display: flex;
//                 gap: 10px;
//             }
//             .chat-input {
//                 flex: 1;
//                 padding: 10px;
//                 border: 1px solid #ddd;
//                 border-radius: 10px;
//             }
//             .send-button {
//                 background: #667eea;
//                 color: white;
//                 border: none;
//                 padding: 10px 20px;
//                 border-radius: 10px;
//                 cursor: pointer;
//             }
//         </style>
//     </head>
//     <body>
//         <div class="chat-container">
//             <div class="chat-header">
//                 <h2>💬 AI Project Assistant</h2>
//                 <p>Ask me anything about your project!</p>
//             </div>
//             <div class="chat-messages" id="chatMessages">
//                 <div class="message ai-message">
//                     <div class="message-content">
//                         Hello! I'm your AI assistant. Ask me anything about your project!
//                     </div>
//                 </div>
//             </div>
//             <div class="chat-input-container">
//                 <input type="text" class="chat-input" id="chatInput" placeholder="Ask a question...">
//                 <button class="send-button" onclick="sendMessage()">Send</button>
//             </div>
//         </div>
//         <script>
//             const vscode = acquireVsCodeApi();
            
//             function sendMessage() {
//                 const input = document.getElementById('chatInput');
//                 const message = input.value.trim();
//                 if (!message) return;
                
//                 const messagesDiv = document.getElementById('chatMessages');
//                 const userMessageDiv = document.createElement('div');
//                 userMessageDiv.className = 'message user-message';
//                 userMessageDiv.innerHTML = '<div class="message-content">' + message + '</div>';
//                 messagesDiv.appendChild(userMessageDiv);
//                 input.value = '';
//                 messagesDiv.scrollTop = messagesDiv.scrollHeight;
                
//                 vscode.postMessage({ command: 'askQuestion', question: message });
//             }
            
//             window.addEventListener('message', event => {
//                 if (event.data.command === 'answer') {
//                     const messagesDiv = document.getElementById('chatMessages');
//                     const aiMessageDiv = document.createElement('div');
//                     aiMessageDiv.className = 'message ai-message';
//                     aiMessageDiv.innerHTML = '<div class="message-content">' + event.data.answer + '</div>';
//                     messagesDiv.appendChild(aiMessageDiv);
//                     messagesDiv.scrollTop = messagesDiv.scrollHeight;
//                 }
//             });
            
//             document.getElementById('chatInput').addEventListener('keypress', (e) => {
//                 if (e.key === 'Enter') sendMessage();
//             });
//         </script>
//     </body>
//     </html>
//     `;
// }

// // Add this function to help with folder-specific questions
// async function getFolderContents(folderName: string): Promise<string> {
//     const folders = vscode.workspace.workspaceFolders;
//     if (!folders) return "No folder open";
    
//     const files = await vscode.workspace.findFiles(
//         `**/${folderName}/**/*`,
//         '**/node_modules/**'
//     );
    
//     if (files.length === 0) {
//         return `No '${folderName}' folder found`;
//     }
    
//     const fileList = files.map(f => {
//         const relative = f.fsPath.replace(folders[0].uri.fsPath, '');
//         return `  - ${relative}`;
//     }).join('\n');
    
//     return `${folderName} folder contains ${files.length} files:\n${fileList}`;
// }

// async function getAIResponse(question: string, analysis: ProjectAnalysis): Promise<string> {
//     // Get actual file structure details
//     const folders = vscode.workspace.workspaceFolders;
//     let pagesFolderInfo = "Not available";
//     let actualFileList: string[] = [];
    
//     if (folders) {
//         try {
//             const allFiles = await vscode.workspace.findFiles('**/*', '**/node_modules/**');
//             actualFileList = allFiles.map(f => f.fsPath.replace(folders[0].uri.fsPath, ''));
            
//             // Check for pages folder specifically
//             const pagesFiles = actualFileList.filter(f => f.includes('/pages/') || f.includes('\\pages\\'));
//             if (pagesFiles.length > 0) {
//                 pagesFolderInfo = `${pagesFiles.length} files:\n${pagesFiles.map(f => `  - ${f}`).join('\n')}`;
//             } else {
//                 const allFolders = [...new Set(actualFileList.map(f => f.split(/[/\\]/)[1]).filter(Boolean))];
//                 pagesFolderInfo = `No '/pages' folder found. Available folders: ${allFolders.join(', ')}`;
//             }
//         } catch (error) {
//             pagesFolderInfo = "Unable to scan folder structure";
//         }
//     }
    
//     // Create detailed context
//     const detailedContext = `You are analyzing a REAL project. Be honest about limitations. Here are the ACTUAL project details:

// PROJECT METRICS:
// - Project Name: ${folders ? folders[0].name : 'Unknown'}
// - Tech Stack: ${analysis.techStack.join(', ')}
// - Complexity Score: ${analysis.complexityScore.toFixed(1)}/100
// - Quality Score: ${analysis.qualityScore.toFixed(1)}/100
// - Bug Risk: ${analysis.bugRisk}
// - Total Files: ${analysis.totalFiles}
// - Is LeetCode Project: ${analysis.isLeetcodeProject}
// - Has APIs: ${analysis.hasAPIs}
// - Has Classes: ${analysis.hasClasses}

// FILE STATISTICS:
// - File Types: ${JSON.stringify(analysis.fileTypes, null, 2)}
// - Top Folders by file count: ${JSON.stringify(analysis.folderFileCount, null, 2)}

// SPECIFIC ANSWER TO USER'S QUESTION: "${question}"

// ABOUT THE PAGES FOLDER:
// ${pagesFolderInfo}

// IMPORTANT RULES:
// 1. If you don't know something, say "I don't have that information from the analysis"
// 2. Don't invent fake data like timelines or tables
// 3. Base answers ONLY on the data above
// 4. Keep responses concise and helpful
// 5. If asking about specific files/folders, refer to the actual structure above

// Based on the ACTUAL project data above, answer this question: ${question}

// Remember: Be honest if data isn't available.`;

//     try {
//         const response = await axios.post('http://localhost:11434/api/generate', {
//             model: 'tinyllama',
//             prompt: detailedContext,
//             stream: false,
//             options: { 
//                 num_predict: 500,
//                 temperature: 0.3  // Lower temperature = more factual, less creative
//             }
//         });
        
//         let aiResponse = response.data.response;
        
//         // Post-process to remove any markdown tables or fake data
//         if (aiResponse.includes('|') && aiResponse.includes('|---|')) {
//             aiResponse = aiResponse.split('\n').filter((line: string) => !line.includes('|---|')).join('\n');
//         }
        
//         return aiResponse;
//     } catch (error) {
//         // Fallback response without AI
//         if (question.toLowerCase().includes('pages folder')) {
//             return `Based on the project analysis, ${pagesFolderInfo}`;
//         }
//         if (question.toLowerCase().includes('bug')) {
//             return `Bug Risk Level: ${analysis.bugRisk}. ${analysis.bugRisk === 'High' ? 'High bug risk detected! Consider code review and testing.' : analysis.bugRisk === 'Medium' ? 'Medium bug risk. Some potential issues found in the code.' : 'Low bug risk. Code quality looks good.'}`;
//         }
//         if (question.toLowerCase().includes('suggestion') || question.toLowerCase().includes('improve')) {
//             return getSimpleSuggestions(analysis);
//         }
//         return `I can answer based on the analysis data. Your project has ${analysis.totalFiles} files, ${analysis.techStack.length} technologies, and a quality score of ${analysis.qualityScore.toFixed(1)}/100. What specific aspect would you like to know about?`;
//     }
// }

// function getSimpleSuggestions(analysis: ProjectAnalysis): string {
//     let suggestions = [];
    
//     if (analysis.complexityScore < 50) {
//         suggestions.push("⚠️ High complexity detected. Consider breaking down complex functions into smaller, reusable pieces.");
//     }
//     if (analysis.qualityScore < 70) {
//         suggestions.push("📝 Add more comments and documentation. Consider implementing stricter TypeScript rules.");
//     }
//     if (analysis.bugRisk === "High") {
//         suggestions.push("🐛 Implement unit tests and integration tests. Add error handling and logging.");
//     }
//     if (analysis.fileTypes['js'] && analysis.fileTypes['ts']) {
//         suggestions.push("🔄 Consider migrating all JavaScript files to TypeScript for better type safety.");
//     }
//     if (Object.keys(analysis.fileTypes).length > 10) {
//         suggestions.push("📦 Too many file types. Consider standardizing your tech stack.");
//     }
    
//     if (suggestions.length === 0) {
//         suggestions.push("✅ Your project looks good! Consider adding more features or optimizing performance.");
//     }
    
//     return suggestions.join("\n\n");
// }

// export function deactivate() {}







import * as vscode from 'vscode';
import { RepositoryIndexer } from './services/repositoryIndexer';
import { QueryRouter } from './chat/queryRouter';
import { AIService } from './services/aiService';
import { ContextRetriever } from './services/contextRetriever';
import { EnhancedDashboard } from './ui/enhancedDashboard';

let currentIndex: any[] = [];
let currentDashboard: EnhancedDashboard | undefined;

export async function activate(context: vscode.ExtensionContext) {
    console.log('AutoArchitect AI is now active!');
    
    // Command: Analyze and index repository
    const indexCommand = vscode.commands.registerCommand(
        'autoarchitect-ai.indexRepository',
        async () => {
            await indexRepository();
        }
    );
    
    // Command: Open intelligent chat
    const chatCommand = vscode.commands.registerCommand(
        'autoarchitect-ai.intelligentChat',
        async () => {
            if (currentIndex.length === 0) {
                const answer = await vscode.window.showWarningMessage(
                    'Repository not indexed. Index now?',
                    'Yes',
                    'No'
                );
                if (answer === 'Yes') {
                    await indexRepository();
                } else {
                    return;
                }
            }
            openIntelligentChat();
        }
    );
    
    // Command: Ask question directly
    const askCommand = vscode.commands.registerCommand(
        'autoarchitect-ai.askQuestion',
        async () => {
            if (currentIndex.length === 0) {
                await indexRepository();
            }
            
            const question = await vscode.window.showInputBox({
                prompt: 'Ask anything about your repository',
                placeHolder: 'e.g., "What APIs are defined?" or "Show me all services"'
            });
            
            if (question) {
                await askQuestionAndShow(question);
            }
        }
    );

	const dashboardCommand = vscode.commands.registerCommand(
        'autoarchitect-ai.showDashboard',
        async () => {
            const indexer = RepositoryIndexer.getInstance();
            const index = indexer.getIndex();
            
            if (index.length === 0) {
                const answer = await vscode.window.showWarningMessage(
                    'Repository not indexed. Index now?',
                    'Yes',
                    'No'
                );
                if (answer === 'Yes') {
                    await vscode.commands.executeCommand('autoarchitect-ai.indexRepository');
                    const newIndex = indexer.getIndex();
                    if (!currentDashboard) {
                        currentDashboard = new EnhancedDashboard(context);
                    }
                    await currentDashboard.show(newIndex);
                }
            } else {
                if (!currentDashboard) {
                    currentDashboard = new EnhancedDashboard(context);
                }
                await currentDashboard.show(index);
            }
        });
    
    context.subscriptions.push(indexCommand, chatCommand, askCommand);
    
    // Auto-index on activation
    await indexRepository();
}

async function indexRepository() {
    const indexer = RepositoryIndexer.getInstance();
    
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: "Indexing repository for intelligent search...",
        cancellable: false
    }, async (progress) => {
        progress.report({ increment: 0, message: "Scanning files..." });
        currentIndex = await indexer.buildIndex(true);
        progress.report({ increment: 100, message: "Index complete!" });
        
        const stats = indexer.getStats();
        vscode.window.showInformationMessage(
            `✅ Indexed ${stats.totalFiles} files, ` +
            `${stats.totalFunctions} functions, ` +
            `${stats.totalClasses} classes, ` +
            `${stats.totalRoutes} APIs`
        );
    });
}

function openIntelligentChat() {
    const panel = vscode.window.createWebviewPanel(
        'intelligentRepoChat',
        '🤖 Intelligent Repository Assistant',
        vscode.ViewColumn.Beside,
        {
            enableScripts: true,
            retainContextWhenHidden: true
        }
    );
    
    panel.webview.html = getIntelligentChatHTML();
    
    panel.webview.onDidReceiveMessage(async (message) => {
        if (message.command === 'askQuestion') {
            const answer = await askQuestionWithContext(message.question);
            panel.webview.postMessage({ command: 'answer', answer });
        }
    });
}

async function askQuestionWithContext(question: string): Promise<string> {
    const indexer = RepositoryIndexer.getInstance();
    const index = indexer.getIndex();
    
    const answer = await QueryRouter.routeQuery(
        question,
        index,
        async (prompt) => await AIService.generateResponse(prompt)
    );
    
    return answer;
}

async function askQuestionAndShow(question: string) {
    const answer = await askQuestionWithContext(question);
    
    // Show in output channel
    const outputChannel = vscode.window.createOutputChannel('AutoArchitect AI');
    outputChannel.clear();
    outputChannel.appendLine(`❓ Question: ${question}\n`);
    outputChannel.appendLine(`🤖 Answer:\n${answer}`);
    outputChannel.show();
}

function getIntelligentChatHTML(): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                margin: 0;
                padding: 20px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                height: 100vh;
            }
            .chat-container {
                max-width: 1000px;
                margin: 0 auto;
                background: white;
                border-radius: 20px;
                overflow: hidden;
                height: 90vh;
                display: flex;
                flex-direction: column;
                box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            }
            .header {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 20px;
                text-align: center;
            }
            .header h1 { margin: 0; font-size: 1.5em; }
            .header p { margin: 5px 0 0; opacity: 0.9; font-size: 0.9em; }
            .messages {
                flex: 1;
                overflow-y: auto;
                padding: 20px;
                background: #f8f9fa;
            }
            .message {
                margin-bottom: 20px;
                animation: slideIn 0.3s ease;
            }
            @keyframes slideIn {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .user-message { text-align: right; }
            .user-message .content {
                background: #667eea;
                color: white;
                display: inline-block;
                padding: 10px 15px;
                border-radius: 20px;
                max-width: 70%;
                text-align: left;
            }
            .ai-message .content {
                background: white;
                color: #333;
                display: inline-block;
                padding: 10px 15px;
                border-radius: 20px;
                max-width: 80%;
                box-shadow: 0 2px 5px rgba(0,0,0,0.1);
                white-space: pre-wrap;
                font-family: monospace;
                font-size: 13px;
            }
            .examples {
                padding: 15px;
                background: #e8eaf6;
                border-top: 1px solid #c5cae9;
                display: flex;
                flex-wrap: wrap;
                gap: 10px;
            }
            .example-chip {
                background: white;
                padding: 8px 15px;
                border-radius: 20px;
                cursor: pointer;
                font-size: 12px;
                transition: all 0.2s;
            }
            .example-chip:hover {
                background: #667eea;
                color: white;
                transform: translateY(-2px);
            }
            .input-area {
                padding: 20px;
                background: white;
                border-top: 1px solid #e0e0e0;
                display: flex;
                gap: 10px;
            }
            input {
                flex: 1;
                padding: 10px;
                border: 1px solid #ddd;
                border-radius: 10px;
                font-size: 14px;
            }
            button {
                padding: 10px 20px;
                background: #667eea;
                color: white;
                border: none;
                border-radius: 10px;
                cursor: pointer;
                font-weight: bold;
            }
            button:hover { background: #5a67d8; }
            .typing { opacity: 0.7; font-style: italic; }
        </style>
    </head>
    <body>
        <div class="chat-container">
            <div class="header">
                <h1>🤖 Intelligent Repository Assistant</h1>
                <p>Powered by Code Parsing + Local LLM</p>
            </div>
            <div class="messages" id="messages">
                <div class="message ai-message">
                    <div class="content">
                        <strong>✅ Repository indexed and ready!</strong><br><br>
                        I can answer questions about your codebase with high accuracy.<br><br>
                        <strong>Try asking:</strong><br>
                        • "List all API endpoints"<br>
                        • "How many services are there?"<br>
                        • "Show me React components"<br>
                        • "What classes are defined?"<br>
                        • "Explain the authentication flow"<br>
                        • "Generate tests for userService.ts"
                    </div>
                </div>
            </div>
            <div class="examples">
                <div class="example-chip" onclick="askQuestion('List all API endpoints')">🌐 List APIs</div>
                <div class="example-chip" onclick="askQuestion('How many services?')">📊 Count services</div>
                <div class="example-chip" onclick="askQuestion('Show React components')">⚛️ Components</div>
                <div class="example-chip" onclick="askQuestion('What classes exist?')">🏗️ Classes</div>
                <div class="example-chip" onclick="askQuestion('Analyze code quality')">⭐ Quality</div>
                <div class="example-chip" onclick="askQuestion('Generate tests for the main file')">🧪 Generate tests</div>
            </div>
            <div class="input-area">
                <input type="text" id="question" placeholder="Ask anything about your repository..." onkeypress="if(event.key==='Enter') sendMessage()">
                <button onclick="sendMessage()">Send</button>
            </div>
        </div>
        <script>
            const vscode = acquireVsCodeApi();
            
            function askQuestion(question) {
                document.getElementById('question').value = question;
                sendMessage();
            }
            
            function sendMessage() {
                const input = document.getElementById('question');
                const question = input.value.trim();
                if (!question) return;
                
                const messagesDiv = document.getElementById('messages');
                
                // Add user message
                const userDiv = document.createElement('div');
                userDiv.className = 'message user-message';
                userDiv.innerHTML = '<div class="content">' + escapeHtml(question) + '</div>';
                messagesDiv.appendChild(userDiv);
                
                // Add typing indicator
                const typingDiv = document.createElement('div');
                typingDiv.className = 'message ai-message';
                typingDiv.id = 'typing';
                typingDiv.innerHTML = '<div class="content typing">🤔 Analyzing repository...</div>';
                messagesDiv.appendChild(typingDiv);
                
                input.value = '';
                messagesDiv.scrollTop = messagesDiv.scrollHeight;
                
                vscode.postMessage({ command: 'askQuestion', question: question });
            }
            
            function escapeHtml(text) {
                const div = document.createElement('div');
                div.textContent = text;
                return div.innerHTML;
            }
            
            window.addEventListener('message', event => {
                if (event.data.command === 'answer') {
                    const typing = document.getElementById('typing');
                    if (typing) typing.remove();
                    
                    const messagesDiv = document.getElementById('messages');
                    const aiDiv = document.createElement('div');
                    aiDiv.className = 'message ai-message';
                    aiDiv.innerHTML = '<div class="content">' + event.data.answer.replace(/\\n/g, '<br>') + '</div>';
                    messagesDiv.appendChild(aiDiv);
                    messagesDiv.scrollTop = messagesDiv.scrollHeight;
                }
            });
        </script>
    </body>
    </html>
    `;
}

export function deactivate() {}