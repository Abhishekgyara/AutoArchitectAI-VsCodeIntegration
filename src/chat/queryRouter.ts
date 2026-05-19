import { ParsedFile } from '../models/FileMetadata';
import { Intent, IntentDetector } from './intentDetector';
import { ContextRetriever } from '../services/contextRetriever';

export class QueryRouter {
    
    static async routeQuery(
        question: string, 
        index: ParsedFile[],
        aiCallback: (prompt: string) => Promise<string>
    ): Promise<string> {
        // Detect intent
        const intent = IntentDetector.detectIntent(question);
        
        // Retrieve relevant context
        const relevantFiles = ContextRetriever.retrieveContext(question, index);
        
        // Handle different intents with specific logic
        switch (intent.type) {
            case 'list':
                return this.handleListIntent(intent, relevantFiles, question);
            
            case 'count':
                return this.handleCountIntent(intent, relevantFiles, question);
            
            case 'generate':
                return this.handleGenerateIntent(intent, relevantFiles, question, aiCallback);
            
            default:
                return this.handleAIIntent(intent, relevantFiles, question, aiCallback);
        }
    }
    
    private static handleListIntent(intent: Intent, files: ParsedFile[], question: string): string {
        let results: string[] = [];
        
        switch (intent.target) {
            case 'services':
                results = files
                    .filter(f => f.classes.some(c => c.toLowerCase().includes('service')))
                    .flatMap(f => f.classes.filter(c => c.toLowerCase().includes('service')).map(c => `${c} (${f.path})`));
                break;
            
            case 'apis':
                results = files.flatMap(f => 
                    f.expressRoutes.map(r => `${r.method.toUpperCase()} ${r.route} (${f.path})`)
                );
                break;
            
            case 'components':
                results = files.flatMap(f => 
                    f.reactComponents.map(c => `${c} (${f.path})`)
                );
                break;
            
            case 'functions':
                results = files.flatMap(f => 
                    f.functions.map(fn => `${fn} (${f.path})`)
                );
                break;
            
            case 'classes':
                results = files.flatMap(f => 
                    f.classes.map(c => `${c} (${f.path})`)
                );
                break;
            
            case 'files':
                results = files.map(f => f.path);
                break;
        }
        
        if (results.length === 0) {
            return `No ${intent.target} found in the repository.`;
        }
        
        return `📋 **Found ${results.length} ${intent.target}:**\n\n${results.map(r => `• ${r}`).join('\n')}`;
    }

    // Add this method to handle bug detection
private static handleBugDetection(files: ParsedFile[]): string {
    const bugs: { file: string; line: number; issue: string }[] = [];
    
    for (const file of files) {
        const lines = file.content.split('\n');
        
        // Check for hardcoded credentials
        if (file.content.match(/password|secret|key|token|auth/i) && 
            file.content.match(/= ['"].{4,}['"]/)) {
            lines.forEach((line, idx) => {
                if (line.match(/password|secret/i) && line.match(/= ['"]/)) {
                    bugs.push({
                        file: file.path,
                        line: idx + 1,
                        issue: "Hardcoded credential detected"
                    });
                }
            });
        }
        
        // Check for deprecated MongoDB authentication
        if (file.content.includes('db.authenticate')) {
            bugs.push({
                file: file.path,
                line: file.content.split('\n').findIndex(l => l.includes('db.authenticate')) + 1,
                issue: "MongoDB 'db.authenticate' is deprecated. Use connection string with credentials instead."
            });
        }
        
        // Check for console.log in production
        if (file.content.includes('console.log') && !file.path.includes('test')) {
            bugs.push({
                file: file.path,
                line: file.content.split('\n').findIndex(l => l.includes('console.log')) + 1,
                issue: "Console.log in production code. Remove or use proper logging."
            });
        }
        
        // Check for missing error handling
        const hasTryCatch = file.content.includes('try') && file.content.includes('except');
        const hasAsync = file.content.includes('async');
        if (hasAsync && !hasTryCatch) {
            bugs.push({
                file: file.path,
                line: 1,
                issue: "Async function without error handling. Add try/catch blocks."
            });
        }
    }
    
    if (bugs.length === 0) {
        return "✅ No critical bugs found in the scanned files!";
    }
    
    let response = "🐛 **Specific Bugs Found:**\n\n";
    bugs.forEach(bug => {
        response += `**${bug.file}** (Line ${bug.line}):\n`;
        response += `   • ${bug.issue}\n\n`;
    });
    
    response += "**Recommendations:**\n";
    response += "• Move credentials to environment variables\n";
    response += "• Use MongoDB connection string: `mongodb://user:pass@localhost:27017`\n";
    response += "• Replace console.log with proper logging library\n";
    response += "• Add try/catch to all async functions\n";
    
    return response;
}
    
    private static handleCountIntent(intent: Intent, files: ParsedFile[], question: string): string {
        let count = 0;
        let details: { [key: string]: number } = {};
        
        switch (intent.target) {
            case 'services':
                files.forEach(f => {
                    const services = f.classes.filter(c => c.toLowerCase().includes('service'));
                    count += services.length;
                    if (services.length > 0) details[f.path] = services.length;
                });
                break;
            
            case 'apis':
                files.forEach(f => {
                    count += f.expressRoutes.length;
                    if (f.expressRoutes.length > 0) details[f.path] = f.expressRoutes.length;
                });
                break;
            
            case 'components':
                files.forEach(f => {
                    count += f.reactComponents.length;
                    if (f.reactComponents.length > 0) details[f.path] = f.reactComponents.length;
                });
                break;
            
            case 'functions':
                files.forEach(f => {
                    count += f.functions.length;
                    if (f.functions.length > 0) details[f.path] = f.functions.length;
                });
                break;
            
            case 'classes':
                files.forEach(f => {
                    count += f.classes.length;
                    if (f.classes.length > 0) details[f.path] = f.classes.length;
                });
                break;
            
            case 'files':
                count = files.length;
                break;
        }
        
        if (count === 0) {
            return `📊 No ${intent.target} found in the repository.`;
        }
        
        let response = `📊 **Total ${intent.target}: ${count}**\n\n`;
        response += `**Breakdown by file:**\n`;
        Object.entries(details).forEach(([file, num]) => {
            response += `• ${file}: ${num}\n`;
        });
        
        return response;
    }
    
    private static async handleGenerateIntent(
        intent: Intent, 
        files: ParsedFile[], 
        question: string,
        aiCallback: (prompt: string) => Promise<string>
    ): Promise<string> {
        const context = ContextRetriever.buildContextString(files, question);
        const prompt = IntentDetector.getIntentPrompt(intent, context);
        
        return await aiCallback(prompt);
    }
    
    private static async handleAIIntent(
        intent: Intent, 
        files: ParsedFile[], 
        question: string,
        aiCallback: (prompt: string) => Promise<string>
    ): Promise<string> {
        const context = ContextRetriever.buildContextString(files, question);
        const prompt = `${IntentDetector.getIntentPrompt(intent, context)}\n\nUser Question: ${question}\n\n${context}`;
        
        return await aiCallback(prompt);
    }
}