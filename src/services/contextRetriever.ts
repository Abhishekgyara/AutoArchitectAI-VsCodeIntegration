import { ParsedFile } from '../models/FileMetadata';

export class ContextRetriever {
    
    static retrieveContext(question: string, index: ParsedFile[]): ParsedFile[] {
        const q = question.toLowerCase();
        const relevantFiles: ParsedFile[] = [];
        
        // Intent-based retrieval
        if (q.includes('service') || q.includes('services')) {
            const serviceFiles = index.filter(f => 
                f.path.toLowerCase().includes('service') ||
                f.classes.some(c => c.toLowerCase().includes('service'))
            );
            relevantFiles.push(...serviceFiles);
        }
        
        if (q.includes('api') || q.includes('endpoint') || q.includes('route')) {
            const apiFiles = index.filter(f => f.expressRoutes.length > 0);
            relevantFiles.push(...apiFiles);
        }
        
        if (q.includes('component') || q.includes('frontend') || q.includes('ui')) {
            const componentFiles = index.filter(f => 
                f.path.includes('component') || 
                f.path.includes('frontend') || 
                f.path.includes('ui') ||
                f.reactComponents.length > 0
            );
            relevantFiles.push(...componentFiles);
        }
        
        if (q.includes('function') || q.includes('method')) {
            const functionFiles = index.filter(f => f.functions.length > 0);
            relevantFiles.push(...functionFiles);
        }
        
        if (q.includes('class') || q.includes('object')) {
            const classFiles = index.filter(f => f.classes.length > 0);
            relevantFiles.push(...classFiles);
        }
        
        if (q.includes('database') || q.includes('db') || q.includes('model')) {
            const dbFiles = index.filter(f => 
                f.path.includes('model') || 
                f.path.includes('schema') ||
                f.path.includes('database') ||
                f.path.includes('migration')
            );
            relevantFiles.push(...dbFiles);
        }
        
        if (q.includes('test') || q.includes('testing')) {
            const testFiles = index.filter(f => 
                f.path.includes('test') || 
                f.path.includes('spec')
            );
            relevantFiles.push(...testFiles);
        }
        
        // If no specific matches, return top files by complexity
        if (relevantFiles.length === 0) {
            return index
                .sort((a, b) => b.complexity - a.complexity)
                .slice(0, 10);
        }
        
        // Remove duplicates and limit to 15 files
        const uniqueFiles = Array.from(new Map(relevantFiles.map(f => [f.path, f])).values());
        return uniqueFiles.slice(0, 15);
    }
    
    static buildContextString(files: ParsedFile[], question: string): string {
        let context = `REPOSITORY CONTEXT (${files.length} relevant files):\n\n`;
        
        for (const file of files) {
            context += `📁 FILE: ${file.path}\n`;
            context += `📊 Lines: ${file.lineCount} | Complexity: ${file.complexity}\n`;
            
            if (file.classes.length > 0) {
                context += `🏷️ Classes: ${file.classes.join(', ')}\n`;
            }
            
            if (file.functions.length > 0) {
                context += `🔧 Functions: ${file.functions.slice(0, 5).join(', ')}${file.functions.length > 5 ? '...' : ''}\n`;
            }
            
            if (file.expressRoutes.length > 0) {
                context += `🌐 API Routes:\n`;
                file.expressRoutes.forEach(route => {
                    context += `   - ${route.method.toUpperCase()} ${route.route}\n`;
                });
            }
            
            if (file.reactComponents.length > 0) {
                context += `⚛️ React Components: ${file.reactComponents.join(', ')}\n`;
            }
            
            if (file.imports.length > 0) {
                context += `📦 Imports: ${file.imports.slice(0, 5).join(', ')}${file.imports.length > 5 ? '...' : ''}\n`;
            }
            
            // Include relevant code snippets
            const relevantSnippet = this.extractRelevantSnippet(file.content, question);
            if (relevantSnippet) {
                context += `💻 Code Snippet:\n\`\`\`\n${relevantSnippet}\n\`\`\`\n`;
            }
            
            context += '\n---\n\n';
        }
        
        return context;
    }
    
    private static extractRelevantSnippet(content: string, question: string, maxLines: number = 20): string | null {
        const lines = content.split('\n');
        const keywords = question.toLowerCase().split(' ').filter(k => k.length > 3);
        
        // Find lines containing keywords
        const relevantIndices: number[] = [];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].toLowerCase();
            if (keywords.some(k => line.includes(k))) {
                relevantIndices.push(i);
            }
        }
        
        if (relevantIndices.length === 0) return null;
        
        // Extract context around first match
        const startLine = Math.max(0, relevantIndices[0] - 5);
        const endLine = Math.min(lines.length, relevantIndices[0] + maxLines);
        
        return lines.slice(startLine, endLine).join('\n');
    }
}