import { ParsedFile } from '../models/FileMetadata';

export class ParserService {
    
    static parseFile(filePath: string, content: string): ParsedFile {
        const language = this.detectLanguage(filePath);
        
        switch (language) {
            case 'typescript':
            case 'javascript':
                return this.parseJavaScript(content, filePath);
            case 'python':
                return this.parsePython(content, filePath);
            default:
                return this.parseGeneric(content, filePath);
        }
    }
    
    private static detectLanguage(filePath: string): string {
        if (filePath.endsWith('.ts') || filePath.endsWith('.tsx')) return 'typescript';
        if (filePath.endsWith('.js') || filePath.endsWith('.jsx')) return 'javascript';
        if (filePath.endsWith('.py')) return 'python';
        if (filePath.endsWith('.java')) return 'java';
        return 'unknown';
    }
    
    private static parseJavaScript(content: string, path: string): ParsedFile {
        // Extract imports
        const imports = [
            ...content.matchAll(/import\s+.*?from\s+['"](.*?)['"]/g),
            ...content.matchAll(/require\(['"](.*?)['"]\)/g)
        ].map(m => m[1]);
        
        // Extract exports
        const exports = [
            ...content.matchAll(/export\s+(\w+)/g),
            ...content.matchAll(/module\.exports\s*=\s*{([^}]+)}/gs)
        ].map(m => m[1]);
        
        // Extract functions
        const functions = [
            ...content.matchAll(/function\s+(\w+)\s*\(/g),
            ...content.matchAll(/(?:const|let|var)\s+(\w+)\s*=\s*\(.*?\)\s*=>/g),
            ...content.matchAll(/async\s+function\s+(\w+)/g)
        ].map(m => m[1]);
        
        // Extract classes
        const classes = [
            ...content.matchAll(/class\s+(\w+)/g),
            ...content.matchAll(/interface\s+(\w+)/g)
        ].map(m => m[1]);
        
        // Extract Express routes
        const expressRoutes = [
            ...content.matchAll(/app\.(get|post|put|delete|patch)\s*\(\s*['"]([^'"]+)['"]/g),
            ...content.matchAll(/router\.(get|post|put|delete|patch)\s*\(\s*['"]([^'"]+)['"]/g)
        ].map(m => ({ method: m[1], route: m[2] }));
        
        // Extract React components
        const reactComponents = [
            ...content.matchAll(/const\s+(\w+)\s*=\s*\(\)\s*=>\s*{/g),
            ...content.matchAll(/function\s+(\w+)\s*\(.*?\)\s*{/g)
        ].filter(m => content.includes('return (') || content.includes('React')).map(m => m[1]);
        
        // Calculate line count and complexity
        const lines = content.split('\n');
        const lineCount = lines.length;
        
        // Simple complexity calculation
        let complexity = 0;
        complexity += (content.match(/if|else|switch|case/g) || []).length * 2;
        complexity += (content.match(/for|while|forEach|map|filter|reduce/g) || []).length * 2;
        complexity += (content.match(/catch/g) || []).length * 3;
        complexity += (content.match(/&&|\|\|/g) || []).length;
        
        return {
            path,
            content,
            imports,
            exports,
            functions,
            classes,
            interfaces: classes, // For now, same as classes
            expressRoutes,
            reactComponents,
            lineCount,
            complexity: Math.min(complexity, 100)
        };
    }
    
    private static parsePython(content: string, path: string): ParsedFile {
    // Extract imports
    const imports = [
        ...content.matchAll(/import\s+(\w+)/g),
        ...content.matchAll(/from\s+(\w+)\s+import/g)
    ].map(m => m[1]);
    
    // Extract functions
    const functions = [
        ...content.matchAll(/def\s+(\w+)\s*\(/g)
    ].map(m => m[1]);
    
    // Extract classes
    const classes = [
        ...content.matchAll(/class\s+(\w+)/g)
    ].map(m => m[1]);
    
    // NEW: Extract Python routes (FastAPI/Flask)
    const expressRoutes: { method: string; route: string }[] = [];
    
    // FastAPI routes
    const fastapiRoutes = [
        ...content.matchAll(/@(?:app|router|api)\.(get|post|put|delete|patch)\s*\(\s*["']([^"']+)["']/gi),
        ...content.matchAll(/@(?:app|router)\.(get|post|put|delete)\s*\(\s*["']([^"']+)["']/gi)
    ];
    fastapiRoutes.forEach(m => {
        expressRoutes.push({ method: m[1].toLowerCase(), route: m[2] });
    });
    
    // Flask routes
    const flaskRoutes = [
        ...content.matchAll(/@app\.route\s*\(\s*["']([^"']+)["'](?:\s*,\s*methods=\[["'](\w+)["']\])?/gi)
    ];
    flaskRoutes.forEach(m => {
        const method = m[2] ? m[2].toLowerCase() : 'get';
        expressRoutes.push({ method, route: m[1] });
    });
    
    const lines = content.split('\n');
    const lineCount = lines.length;
    
    let complexity = 0;
    complexity += (content.match(/if|elif|else/g) || []).length * 2;
    complexity += (content.match(/for|while/g) || []).length * 2;
    complexity += (content.match(/try|except/g) || []).length * 3;
    complexity += (content.match(/async|await/g) || []).length;
    
    return {
        path,
        content,
        imports,
        exports: [],
        functions,
        classes,
        interfaces: [],
        expressRoutes, // Now includes Python routes!
        reactComponents: [],
        lineCount,
        complexity: Math.min(complexity, 100)
    };
}
    
    private static parseGeneric(content: string, path: string): ParsedFile {
        const lines = content.split('\n');
        const lineCount = lines.length;
        
        return {
            path,
            content,
            imports: [],
            exports: [],
            functions: [],
            classes: [],
            interfaces: [],
            expressRoutes: [],
            reactComponents: [],
            lineCount,
            complexity: 0
        };
    }
}