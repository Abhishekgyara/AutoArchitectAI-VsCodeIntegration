import * as vscode from 'vscode';
import * as path from 'path';
import { ParsedFile } from '../models/FileMetadata';

// Define proper types for folder tree
interface FileNode {
    path: string;
    complexity: number;
}

interface FolderNode {
    [key: string]: FolderNode | FileNode;
}

interface ComplexityItem {
    path: string;
    complexity: number;
}

export class EnhancedDashboard {
    private panel: vscode.WebviewPanel | undefined;
    private currentIndex: ParsedFile[] = [];
    private searchResults: ParsedFile[] = [];
    private recentFiles: string[] = [];
    private bookmarkedFiles: Set<string> = new Set();

    constructor(private context: vscode.ExtensionContext) {
        this.loadUserPreferences();
    }

    async show(index: ParsedFile[]) {
        this.currentIndex = index;
        
        if (!this.panel) {
            this.panel = vscode.window.createWebviewPanel(
                'enhancedDashboard',
                '🏗️ AutoArchitect AI - Intelligence Dashboard',
                vscode.ViewColumn.One,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true,
                    localResourceRoots: [this.context.extensionUri]
                }
            );

            this.panel.onDidDispose(() => {
                this.panel = undefined;
            });

            this.panel.webview.onDidReceiveMessage(async (message) => {
                await this.handleWebviewMessage(message);
            });
        }

        this.panel.webview.html = await this.getDashboardHTML();
        this.panel.reveal();
    }

    private async getDashboardHTML(): Promise<string> {
        const stats = this.calculateStats();
        const fileTypeData = this.getFileTypeData();
        const complexityData = this.getComplexityData();
        const folderTree = this.buildFolderTree();
        
        return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AutoArchitect AI Dashboard</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/mermaid@10.6.0/dist/mermaid.min.js"></script>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 20px;
            min-height: 100vh;
        }

        .dashboard-container {
            max-width: 1600px;
            margin: 0 auto;
            background: white;
            border-radius: 20px;
            overflow: hidden;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }

        .dashboard-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px 40px;
        }

        .dashboard-header h1 {
            font-size: 2em;
            margin-bottom: 10px;
        }

        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            padding: 30px 40px;
            background: #f8f9fa;
            border-bottom: 1px solid #e0e0e0;
        }

        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 15px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            transition: transform 0.3s ease;
        }

        .stat-card:hover {
            transform: translateY(-5px);
        }

        .stat-card h3 {
            color: #667eea;
            margin-bottom: 10px;
            font-size: 0.9em;
            text-transform: uppercase;
        }

        .stat-value {
            font-size: 2.5em;
            font-weight: bold;
            color: #333;
        }

        .search-section {
            padding: 20px 40px;
            background: white;
            border-bottom: 1px solid #e0e0e0;
        }

        .search-bar {
            display: flex;
            gap: 15px;
            margin-bottom: 15px;
            flex-wrap: wrap;
        }

        .search-input {
            flex: 2;
            padding: 12px 20px;
            border: 2px solid #e0e0e0;
            border-radius: 10px;
            font-size: 14px;
        }

        .search-input:focus {
            outline: none;
            border-color: #667eea;
        }

        .filter-group {
            flex: 1;
            display: flex;
            gap: 10px;
        }

        .filter-select {
            flex: 1;
            padding: 12px;
            border: 2px solid #e0e0e0;
            border-radius: 10px;
            background: white;
            cursor: pointer;
        }

        .recent-files {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
            margin-top: 15px;
            padding-top: 15px;
            border-top: 1px solid #f0f0f0;
        }

        .recent-chip {
            background: #f0f0f0;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 12px;
            cursor: pointer;
            transition: background 0.2s;
        }

        .recent-chip:hover {
            background: #667eea;
            color: white;
        }

        .dashboard-content {
            display: grid;
            grid-template-columns: 350px 1fr;
            gap: 0;
            min-height: 600px;
        }

        .sidebar {
            background: #f8f9fa;
            border-right: 1px solid #e0e0e0;
            padding: 20px;
            overflow-y: auto;
            max-height: 800px;
        }

        .folder-tree {
            font-family: 'Courier New', monospace;
            font-size: 13px;
        }

        .tree-node {
            margin-left: 20px;
            user-select: none;
        }

        .tree-item {
            padding: 5px 10px;
            cursor: pointer;
            border-radius: 5px;
            transition: background 0.2s;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .tree-item:hover {
            background: #e0e0e0;
        }

        .complexity-badge {
            font-size: 10px;
            padding: 2px 6px;
            border-radius: 10px;
            font-weight: bold;
        }

        .complexity-low { background: #4CAF50; color: white; }
        .complexity-medium { background: #ff9800; color: white; }
        .complexity-high { background: #f44336; color: white; }

        .main-content {
            padding: 20px;
            overflow-y: auto;
            max-height: 800px;
        }

        .charts-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }

        .chart-card {
            background: white;
            padding: 20px;
            border-radius: 15px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }

        .chart-card h3 {
            margin-bottom: 15px;
            color: #667eea;
        }

        canvas {
            max-height: 300px;
        }

        .heatmap-container {
            background: white;
            padding: 20px;
            border-radius: 15px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            margin-bottom: 30px;
        }

        .heatmap-item {
            display: flex;
            align-items: center;
            padding: 8px;
            border-bottom: 1px solid #f0f0f0;
            cursor: pointer;
        }

        .heatmap-item:hover {
            background: #f8f9fa;
        }

        .heatmap-bar {
            height: 30px;
            border-radius: 5px;
            margin-right: 10px;
            transition: width 0.3s ease;
        }

        .file-path {
            flex: 1;
            font-size: 12px;
            font-family: monospace;
        }

        .complexity-value {
            font-weight: bold;
            margin-left: 10px;
        }

        .quality-dashboard {
            background: white;
            padding: 20px;
            border-radius: 15px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            margin-bottom: 30px;
        }

        .gauge-container {
            text-align: center;
            padding: 20px;
        }

        .metrics-list {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-top: 20px;
        }

        .metric-item {
            padding: 15px;
            background: #f8f9fa;
            border-radius: 10px;
            text-align: center;
        }

        .metric-value {
            font-size: 1.5em;
            font-weight: bold;
            color: #667eea;
        }

        .file-preview {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 80%;
            max-width: 800px;
            max-height: 80%;
            background: white;
            border-radius: 15px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            z-index: 1000;
            display: none;
            flex-direction: column;
        }

        .preview-header {
            padding: 15px 20px;
            background: #667eea;
            color: white;
            border-radius: 15px 15px 0 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .preview-content {
            padding: 20px;
            overflow-y: auto;
            max-height: 500px;
        }

        .preview-content pre {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 10px;
            overflow-x: auto;
            font-size: 12px;
        }

        .close-preview {
            cursor: pointer;
            font-size: 24px;
        }

        .overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.5);
            z-index: 999;
            display: none;
        }

        .export-buttons {
            display: flex;
            gap: 10px;
            padding: 20px 40px;
            background: #f8f9fa;
            border-top: 1px solid #e0e0e0;
        }

        .btn {
            padding: 10px 20px;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            font-weight: bold;
            transition: all 0.3s;
        }

        .btn-primary {
            background: #667eea;
            color: white;
        }

        .btn-primary:hover {
            background: #5a67d8;
            transform: translateY(-2px);
        }

        .btn-success {
            background: #4CAF50;
            color: white;
        }

        .btn-secondary {
            background: #6c757d;
            color: white;
        }

        @media (max-width: 768px) {
            .dashboard-content {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="dashboard-container">
        <div class="dashboard-header">
            <h1>🏗️ AutoArchitect AI - Intelligence Dashboard</h1>
            <p>Complete repository analysis with visual analytics and code intelligence</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <h3>📊 Total Files</h3>
                <div class="stat-value">${stats.totalFiles}</div>
                <div class="stat-trend">📈 ${stats.uniqueTypes} file types</div>
            </div>
            <div class="stat-card">
                <h3>⭐ Code Quality</h3>
                <div class="stat-value">${stats.avgQuality}</div>
                <div class="stat-trend">${stats.qualityTrend}</div>
            </div>
            <div class="stat-card">
                <h3>🔄 Complexity</h3>
                <div class="stat-value">${stats.avgComplexity}</div>
                <div class="stat-trend">🔥 ${stats.highComplexityFiles} high complexity files</div>
            </div>
            <div class="stat-card">
                <h3>🐛 Bug Risk</h3>
                <div class="stat-value">${stats.bugRisk}</div>
                <div class="stat-trend">${stats.bugCount} issues found</div>
            </div>
        </div>

        <div class="search-section">
            <div class="search-bar">
                <input type="text" class="search-input" id="searchInput" placeholder="🔍 Search files...">
                <div class="filter-group">
                    <select class="filter-select" id="typeFilter">
                        <option value="">All Types</option>
                        ${Object.keys(fileTypeData).map(type => `<option value="${type}">.${type}</option>`).join('')}
                    </select>
                    <select class="filter-select" id="complexityFilter">
                        <option value="">All Complexity</option>
                        <option value="low">Low (0-33)</option>
                        <option value="medium">Medium (34-66)</option>
                        <option value="high">High (67-100)</option>
                    </select>
                </div>
            </div>
            <div class="recent-files" id="recentFiles">
                ${this.recentFiles.map(file => `<div class="recent-chip" onclick="loadFile('${file.replace(/\\/g, '\\\\')}')">📄 ${path.basename(file)}</div>`).join('')}
            </div>
        </div>

        <div class="dashboard-content">
            <div class="sidebar">
                <h3>📁 Folder Structure</h3>
                <div class="folder-tree" id="folderTree">
                    ${this.renderFolderTreeHTML(folderTree)}
                </div>
            </div>

            <div class="main-content">
                <div class="charts-grid">
    <div class="chart-card">
        <h3>📊 File Type Distribution (Bar Chart)</h3>
        <div id="barChartContainer" style="min-height: 300px;">
            ${Object.entries(fileTypeData).map(([type, count]) => {
                const total = Object.values(fileTypeData).reduce((a: number, b: number) => a + b, 0);
                const percentage = (count / total) * 100;
                return `
                    <div style="margin: 10px 0;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                            <span>${type}</span>
                            <span>${count} files (${percentage.toFixed(1)}%)</span>
                        </div>
                        <div style="background: #e0e0e0; border-radius: 10px; overflow: hidden;">
                            <div style="width: ${percentage}%; background: #667eea; height: 30px; display: flex; align-items: center; justify-content: flex-end; padding-right: 10px; color: white; font-weight: bold;">
                                ${percentage > 15 ? `${percentage.toFixed(1)}%` : ''}
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    </div>
    
    <div class="chart-card">
        <h3>🥧 File Type Distribution (Pie Chart)</h3>
        <div id="pieChartContainer" style="min-height: 300px; display: flex; justify-content: center; align-items: center;">
            <div style="text-align: center;">
                ${Object.entries(fileTypeData).map(([type, count], index) => {
                    const total = Object.values(fileTypeData).reduce((a: number, b: number) => a + b, 0);
                    const percentage = (count / total) * 100;
                    const colors = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#00f2fe', '#43e97b', '#fa709a'];
                    return `
                        <div style="margin: 10px 0; display: flex; align-items: center;">
                            <div style="width: 20px; height: 20px; background: ${colors[index % colors.length]}; border-radius: 50%; margin-right: 10px;"></div>
                            <span>${type}: ${percentage.toFixed(1)}% (${count} files)</span>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    </div>
</div>

                <div class="heatmap-container">
                    <h3>🔥 Complexity Heatmap</h3>
                    <div id="heatmap">
                        ${complexityData.map(file => `
                            <div class="heatmap-item" onclick="loadFile('${file.path.replace(/\\/g, '\\\\')}')">
                                <div class="heatmap-bar" style="width: ${(file.complexity / 100) * 100}%; background: ${this.getComplexityColor(file.complexity)}"></div>
                                <div class="file-path">📄 ${file.path}</div>
                                <div class="complexity-value">${file.complexity}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="quality-dashboard">
                    <h3>⭐ Code Quality Dashboard</h3>
                    <div class="gauge-container">
                        <canvas id="qualityGauge" width="200" height="200"></canvas>
                        <div style="margin-top: 10px;">
                            <span class="metric-value">${stats.avgQuality}/100</span>
                        </div>
                    </div>
                    <div class="metrics-list">
                        <div class="metric-item">
                            <div class="metric-value">${stats.totalFunctions}</div>
                            <div>Functions</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-value">${stats.totalClasses}</div>
                            <div>Classes</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-value">${stats.totalLines}</div>
                            <div>Lines of Code</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-value">${stats.commentRatio}%</div>
                            <div>Comment Ratio</div>
                        </div>
                    </div>
                </div>

                <div id="searchResults"></div>
            </div>
        </div>

        <div class="export-buttons">
            <button class="btn btn-primary" onclick="exportPDF()">📄 Export PDF Report</button>
            <button class="btn btn-success" onclick="exportMarkdown()">📝 Export Markdown</button>
            <button class="btn btn-secondary" onclick="exportJSON()">📊 Export JSON</button>
            <button class="btn btn-primary" onclick="refreshDashboard()">🔄 Refresh</button>
        </div>
    </div>

    <div class="overlay" id="overlay" onclick="closePreview()"></div>
    <div class="file-preview" id="filePreview">
        <div class="preview-header">
            <span id="previewTitle">File Preview</span>
            <span class="close-preview" onclick="closePreview()">×</span>
        </div>
        <div class="preview-content" id="previewContent">
            <pre><code id="previewCode">Loading...</code></pre>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        let barChart, pieChart, qualityGauge;
        
        function initCharts() {
            const barCtx = document.getElementById('barChart').getContext('2d');
            barChart = new Chart(barCtx, {
                type: 'bar',
                data: {
                    labels: ${JSON.stringify(Object.keys(fileTypeData))},
                    datasets: [{
                        label: 'File Count',
                        data: ${JSON.stringify(Object.values(fileTypeData))},
                        backgroundColor: 'rgba(102, 126, 234, 0.6)',
                        borderColor: 'rgba(102, 126, 234, 1)',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    scales: { y: { beginAtZero: true, title: { display: true, text: 'Number of Files' } } }
                }
            });

            const pieCtx = document.getElementById('pieChart').getContext('2d');
            pieChart = new Chart(pieCtx, {
                type: 'pie',
                data: {
                    labels: ${JSON.stringify(Object.keys(fileTypeData))},
                    datasets: [{
                        data: ${JSON.stringify(Object.values(fileTypeData))},
                        backgroundColor: ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#00f2fe', '#43e97b', '#fa709a']
                    }]
                },
                options: { responsive: true }
            });

            const gaugeCtx = document.getElementById('qualityGauge').getContext('2d');
            qualityGauge = new Chart(gaugeCtx, {
                type: 'doughnut',
                data: {
                    datasets: [{
                        data: [${stats.avgQuality}, 100 - ${stats.avgQuality}],
                        backgroundColor: ['#4CAF50', '#e0e0e0'],
                        borderWidth: 0
                    }]
                },
                options: {
                    cutout: '70%',
                    responsive: true,
                    maintainAspectRatio: true
                }
            });
        }

        let searchTimeout;
        
        function performSearch() {
            const searchTerm = document.getElementById('searchInput').value;
            const fileType = document.getElementById('typeFilter').value;
            const complexity = document.getElementById('complexityFilter').value;
            
            vscode.postMessage({ 
                command: 'searchFiles', 
                searchTerm, 
                fileType, 
                complexity 
            });
        }
        
        document.getElementById('searchInput').addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(performSearch, 300);
        });
        
        document.getElementById('typeFilter').addEventListener('change', performSearch);
        document.getElementById('complexityFilter').addEventListener('change', performSearch);
        
        function loadFile(filePath) {
            vscode.postMessage({ command: 'previewFile', filePath });
        }
        
        function showPreview(title, content) {
            document.getElementById('previewTitle').textContent = title;
            document.getElementById('previewCode').textContent = content;
            document.getElementById('filePreview').style.display = 'flex';
            document.getElementById('overlay').style.display = 'block';
        }
        
        function closePreview() {
            document.getElementById('filePreview').style.display = 'none';
            document.getElementById('overlay').style.display = 'none';
        }
        
        function exportPDF() {
            vscode.postMessage({ command: 'exportPDF' });
        }
        
        function exportMarkdown() {
            vscode.postMessage({ command: 'exportMarkdown' });
        }
        
        function exportJSON() {
            vscode.postMessage({ command: 'exportJSON' });
        }
        
        function refreshDashboard() {
            vscode.postMessage({ command: 'refresh' });
        }
        
        window.addEventListener('message', event => {
            const message = event.data;
            switch (message.command) {
                case 'searchResults':
                    displaySearchResults(message.results);
                    break;
                case 'fileContent':
                    showPreview(message.path, message.content);
                    break;
            }
        });
        
        function displaySearchResults(results) {
            const container = document.getElementById('searchResults');
            if (!results || results.length === 0) {
                container.innerHTML = '<div class="chart-card"><p>No files found matching your criteria.</p></div>';
                return;
            }
            
            container.innerHTML = \`
                <div class="chart-card">
                    <h3>🔍 Search Results (\${results.length} files)</h3>
                    <div style="max-height: 400px; overflow-y: auto;">
                        \${results.map(file => \`
                            <div class="heatmap-item" onclick="loadFile('\${file.path.replace(/\\\\/g, '\\\\\\\\')}')">
                                <div class="file-path">📄 \${file.path}</div>
                                <div class="complexity-value">Complexity: \${file.complexity}</div>
                            </div>
                        \`).join('')}
                    </div>
                </div>
            \`;
        }
        
        initCharts();
        function toggleFolder(element) {
        const children = element.parentElement.querySelector('.folder-children');
        if (children) {
            children.style.display = children.style.display === 'none' ? 'block' : 'none';
        }
    }

// Make toggleFolder available globally
(global as any).toggleFolder = toggleFolder;
    </script>
</body>
</html>
        `;
    }

    private renderFolderTreeHTML(tree: FolderNode, level: number = 0): string {
        let html = '';
        
        for (const [name, item] of Object.entries(tree)) {
            const isFolder = typeof item === 'object' && item !== null && !('path' in item);
            const icon = isFolder ? '📁' : '📄';
            let complexity = 0;
            
            if (!isFolder && item && typeof item === 'object' && 'complexity' in item) {
                complexity = (item as FileNode).complexity;
            } else if (isFolder && item && typeof item === 'object') {
                complexity = this.getFolderComplexity(item as FolderNode);
            }
            
            const complexityClass = this.getComplexityClass(complexity);
            
            if (isFolder) {
                html += `
                    <div class="tree-node" style="margin-left: ${level * 20}px">
                        <div class="tree-item" onclick="toggleFolder(this)">
                            <span class="folder-icon">${icon}</span>
                            <span class="folder-name">${name}</span>
                        </div>
                        <div class="folder-children" style="display: none;">
                            ${this.renderFolderTreeHTML(item as FolderNode, level + 1)}
                        </div>
                    </div>
                `;
            } else if (item && typeof item === 'object' && 'path' in item) {
                html += `
                    <div class="tree-node" style="margin-left: ${level * 20}px">
                        <div class="tree-item" onclick="loadFile('${(item as FileNode).path.replace(/\\/g, '\\\\')}')">
                            <span class="file-icon">${icon}</span>
                            <span class="file-name">${name}</span>
                            <span class="complexity-badge ${complexityClass}">${complexity}</span>
                        </div>
                    </div>
                `;
            }
        }
        
        return html;
    }

    private calculateStats() {
        const totalFiles = this.currentIndex.length;
        const avgQuality = totalFiles > 0 ? Math.round(this.currentIndex.reduce((sum, f) => sum + (100 - f.complexity), 0) / totalFiles) : 0;
        const avgComplexity = totalFiles > 0 ? Math.round(this.currentIndex.reduce((sum, f) => sum + f.complexity, 0) / totalFiles) : 0;
        const highComplexityFiles = this.currentIndex.filter(f => f.complexity > 70).length;
        const totalFunctions = this.currentIndex.reduce((sum, f) => sum + f.functions.length, 0);
        const totalClasses = this.currentIndex.reduce((sum, f) => sum + f.classes.length, 0);
        const totalLines = this.currentIndex.reduce((sum, f) => sum + f.lineCount, 0);
        const commentRatio = totalFiles > 0 ? Math.round((this.currentIndex.filter(f => f.content.includes('//') || f.content.includes('#')).length / totalFiles) * 100) : 0;
        
        const uniqueTypes = new Set(this.currentIndex.map(f => path.extname(f.path).slice(1))).size;
        
        let bugRisk = 'Low';
        let bugCount = 0;
        
        this.currentIndex.forEach(file => {
            if (file.content.includes('console.log')) bugCount++;
            if (file.content.includes('TODO')) bugCount++;
            if (file.content.includes('FIXME')) bugCount++;
        });
        
        if (bugCount > 20) bugRisk = 'High';
        else if (bugCount > 10) bugRisk = 'Medium';
        
        let qualityTrend = '→ Good';
        if (avgQuality > 70) qualityTrend = '↑ Excellent';
        else if (avgQuality < 50) qualityTrend = '↓ Needs Improvement';
        
        return {
            totalFiles,
            avgQuality,
            avgComplexity,
            highComplexityFiles,
            totalFunctions,
            totalClasses,
            totalLines,
            commentRatio,
            uniqueTypes,
            bugRisk,
            bugCount,
            qualityTrend
        };
    }

    private getFileTypeData(): { [key: string]: number } {
        const data: { [key: string]: number } = {};
        this.currentIndex.forEach(file => {
            const ext = path.extname(file.path).slice(1) || 'no extension';
            data[ext] = (data[ext] || 0) + 1;
        });
        return data;
    }

    private getComplexityData(): ComplexityItem[] {
        return this.currentIndex
            .map(file => ({ path: file.path, complexity: file.complexity }))
            .sort((a, b) => b.complexity - a.complexity)
            .slice(0, 50);
    }

    private buildFolderTree(): FolderNode {
        const tree: FolderNode = {};
        
        this.currentIndex.forEach(file => {
            const parts = file.path.split(/[/\\]/);
            let current = tree;
            
            for (let i = 0; i < parts.length; i++) {
                const part = parts[i];
                if (i === parts.length - 1) {
                    current[part] = { path: file.path, complexity: file.complexity } as FileNode;
                } else {
                    if (!current[part]) {
                        current[part] = {};
                    }
                    current = current[part] as FolderNode;
                }
            }
        });
        
        return tree;
    }

    private getFolderComplexity(folder: FolderNode): number {
        let totalComplexity = 0;
        let fileCount = 0;
        
        const traverse = (obj: FolderNode) => {
            for (const [, value] of Object.entries(obj)) {
                if (value && typeof value === 'object') {
                    if ('path' in value && 'complexity' in value) {
                        totalComplexity += (value as FileNode).complexity || 0;
                        fileCount++;
                    } else {
                        traverse(value as FolderNode);
                    }
                }
            }
        };
        
        traverse(folder);
        return fileCount > 0 ? Math.round(totalComplexity / fileCount) : 0;
    }

    private getComplexityClass(complexity: number): string {
        if (complexity <= 33) return 'complexity-low';
        if (complexity <= 66) return 'complexity-medium';
        return 'complexity-high';
    }

    private getComplexityColor(complexity: number): string {
        if (complexity <= 33) return '#4CAF50';
        if (complexity <= 66) return '#ff9800';
        return '#f44336';
    }

    private loadUserPreferences() {
        const stored = this.context.globalState.get<string[]>('recentFiles', []);
        this.recentFiles = stored.slice(0, 10);
        
        const bookmarked = this.context.globalState.get<string[]>('bookmarkedFiles', []);
        this.bookmarkedFiles = new Set(bookmarked);
    }

    private async handleWebviewMessage(message: any) {
        switch (message.command) {
            case 'searchFiles':
                await this.handleSearch(message.searchTerm, message.fileType, message.complexity);
                break;
            case 'previewFile':
                await this.handleFilePreview(message.filePath);
                break;
            case 'exportPDF':
                await this.exportPDFReport();
                break;
            case 'exportMarkdown':
                await this.exportMarkdownReport();
                break;
            case 'exportJSON':
                await this.exportJSONReport();
                break;
            case 'refresh':
                vscode.commands.executeCommand('autoarchitect-ai.indexRepository');
                break;
        }
    }

    private async handleSearch(searchTerm: string, fileType: string, complexity: string) {
        let results = [...this.currentIndex];
        
        if (searchTerm) {
            const lowerTerm = searchTerm.toLowerCase();
            results = results.filter(f => 
                f.path.toLowerCase().includes(lowerTerm) ||
                f.functions.some(fn => fn.toLowerCase().includes(lowerTerm)) ||
                f.classes.some(c => c.toLowerCase().includes(lowerTerm))
            );
        }
        
        if (fileType) {
            results = results.filter(f => f.path.endsWith(`.${fileType}`));
        }
        
        if (complexity) {
            if (complexity === 'low') results = results.filter(f => f.complexity <= 33);
            else if (complexity === 'medium') results = results.filter(f => f.complexity > 33 && f.complexity <= 66);
            else if (complexity === 'high') results = results.filter(f => f.complexity > 66);
        }
        
        this.panel?.webview.postMessage({
            command: 'searchResults',
            results: results.map(f => ({ path: f.path, complexity: f.complexity }))
        });
    }

    private async handleFilePreview(filePath: string) {
        try {
            const fs = require('fs').promises;
            const content = await fs.readFile(filePath, 'utf-8');
            
            this.recentFiles = [filePath, ...this.recentFiles.filter(f => f !== filePath)].slice(0, 10);
            await this.context.globalState.update('recentFiles', this.recentFiles);
            
            this.panel?.webview.postMessage({
                command: 'fileContent',
                path: filePath,
                content: content.length > 10000 ? content.substring(0, 10000) + '\n\n... (truncated)' : content
            });
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to preview file: ${error}`);
        }
    }

    private async exportPDFReport() {
        const stats = this.calculateStats();
        const report = this.generateReportHTML(stats);
        
        const fs = require('fs').promises;
        const tempFile = path.join(__dirname, '../../report.html');
        await fs.writeFile(tempFile, report);
        
        vscode.window.showInformationMessage('Report generated! Use browser print (Ctrl+P) to save as PDF.');
        vscode.env.openExternal(vscode.Uri.file(tempFile));
    }
    

    private async exportMarkdownReport() {
        const stats = this.calculateStats();
        let markdown = `# AutoArchitect AI - Architecture Report\n\n`;
        markdown += `## Project Statistics\n\n`;
        markdown += `- **Total Files:** ${stats.totalFiles}\n`;
        markdown += `- **Code Quality:** ${stats.avgQuality}/100\n`;
        markdown += `- **Complexity Score:** ${stats.avgComplexity}/100\n`;
        markdown += `- **Bug Risk:** ${stats.bugRisk}\n\n`;
        
        markdown += `## File Type Distribution\n\n`;
        markdown += `| Type | Count |\n`;
        markdown += `|------|-------|\n`;
        Object.entries(this.getFileTypeData()).forEach(([type, count]) => {
            markdown += `| ${type} | ${count} |\n`;
        });
        
        markdown += `\n## High Complexity Files\n\n`;
        this.getComplexityData().slice(0, 10).forEach(file => {
            markdown += `- ${file.path} (Complexity: ${file.complexity})\n`;
        });
        
        const fs = require('fs').promises;
        const folders = vscode.workspace.workspaceFolders;
        if (folders) {
            const reportPath = path.join(folders[0].uri.fsPath, 'AUTOARCHITECT_REPORT.md');
            await fs.writeFile(reportPath, markdown);
            vscode.window.showInformationMessage(`Report saved to ${reportPath}`);
        }
    }

    private async exportJSONReport() {
        const report = {
            timestamp: new Date().toISOString(),
            stats: this.calculateStats(),
            fileTypes: this.getFileTypeData(),
            complexityData: this.getComplexityData(),
            files: this.currentIndex.map(f => ({
                path: f.path,
                complexity: f.complexity,
                functions: f.functions.length,
                classes: f.classes.length,
                lines: f.lineCount
            }))
        };
        
        const fs = require('fs').promises;
        const pathLib = require('path');
        const folders = vscode.workspace.workspaceFolders;
        if (folders) {
            const reportPath = pathLib.join(folders[0].uri.fsPath, 'AUTOARCHITECT_DATA.json');
            await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
            vscode.window.showInformationMessage(`JSON data saved to ${reportPath}`);
        }
    }

    private generateReportHTML(stats: any): string {
        return `
<!DOCTYPE html>
<html>
<head>
    <title>AutoArchitect AI Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        h1 { color: #667eea; }
        .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin: 20px 0; }
        .stat-card { padding: 20px; background: #f8f9fa; border-radius: 10px; }
        .stat-value { font-size: 2em; font-weight: bold; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { padding: 10px; border: 1px solid #ddd; text-align: left; }
        th { background: #667eea; color: white; }
    </style>
</head>
<body>
    <h1>🏗️ AutoArchitect AI - Architecture Report</h1>
    <p>Generated on ${new Date().toLocaleString()}</p>
    
    <div class="stats">
        <div class="stat-card">
            <div class="stat-value">${stats.totalFiles}</div>
            <div>Total Files</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${stats.avgQuality}/100</div>
            <div>Code Quality</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${stats.avgComplexity}</div>
            <div>Complexity Score</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${stats.bugRisk}</div>
            <div>Bug Risk</div>
        </div>
    </div>
    
    <h2>File Type Distribution</h2>
    <table>
        <tr><th>File Type</th><th>Count</th></tr>
        ${Object.entries(this.getFileTypeData()).map(([type, count]) => `<tr><td>.${type}</td><td>${count}</td></tr>`).join('')}
    </table>
    
    <h2>Top 10 Most Complex Files</h2>
    <table>
        <tr><th>File Path</th><th>Complexity Score</th></tr>
        ${this.getComplexityData().slice(0, 10).map(file => `<tr><td>${file.path}</td><td>${file.complexity}</td></tr>`).join('')}
    </table>
</body>
</html>
        `;
    }
}

// Helper function for toggling folders in the webview
 