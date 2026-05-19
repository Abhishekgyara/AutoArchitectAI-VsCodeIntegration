export interface Intent {
    type: 'list' | 'count' | 'explain' | 'generate' | 'analyze' | 'unknown';
    target: string;
    confidence: number;
}

export class IntentDetector {
    
    static detectIntent(question: string): Intent {
        const q = question.toLowerCase();
        
        // List intent
        if (q.match(/list|show|display|what.*are|which.*exist/)) {
            if (q.includes('service')) return { type: 'list', target: 'services', confidence: 0.9 };
            if (q.includes('api') || q.includes('route') || q.includes('endpoint')) return { type: 'list', target: 'apis', confidence: 0.9 };
            if (q.includes('component')) return { type: 'list', target: 'components', confidence: 0.9 };
            if (q.includes('function')) return { type: 'list', target: 'functions', confidence: 0.9 };
            if (q.includes('class')) return { type: 'list', target: 'classes', confidence: 0.9 };
            if (q.includes('file')) return { type: 'list', target: 'files', confidence: 0.8 };
            return { type: 'list', target: 'files', confidence: 0.6 };
        }
        
        // Count intent
        if (q.match(/how many|count|number of/)) {
            if (q.includes('service')) return { type: 'count', target: 'services', confidence: 0.9 };
            if (q.includes('api') || q.includes('route')) return { type: 'count', target: 'apis', confidence: 0.9 };
            if (q.includes('component')) return { type: 'count', target: 'components', confidence: 0.9 };
            if (q.includes('function')) return { type: 'count', target: 'functions', confidence: 0.9 };
            if (q.includes('class')) return { type: 'count', target: 'classes', confidence: 0.9 };
            if (q.includes('file')) return { type: 'count', target: 'files', confidence: 0.8 };
            return { type: 'count', target: 'files', confidence: 0.7 };
        }
        
        // Generate intent
        if (q.match(/generate|create|make|build/)) {
            if (q.includes('test')) return { type: 'generate', target: 'tests', confidence: 0.9 };
            if (q.includes('doc')) return { type: 'generate', target: 'documentation', confidence: 0.9 };
            if (q.includes('diagram')) return { type: 'generate', target: 'diagram', confidence: 0.9 };
            if (q.includes('readme')) return { type: 'generate', target: 'readme', confidence: 0.9 };
            return { type: 'generate', target: 'code', confidence: 0.7 };
        }
        
        // Explain intent
        if (q.match(/explain|how does|what does|describe|tell me about/)) {
            return { type: 'explain', target: 'code', confidence: 0.8 };
        }
        
        // Analyze intent
        if (q.match(/analyze|review|check|quality|bug|issue|problem/)) {
            return { type: 'analyze', target: 'quality', confidence: 0.85 };
        }
        
        return { type: 'unknown', target: 'general', confidence: 0.5 };
    }
    
    static getIntentPrompt(intent: Intent, context: string): string {
        switch (intent.type) {
            case 'list':
                return `Based on the repository context below, list all ${intent.target} found in the code. Format as a bullet list with file paths.`;
            
            case 'count':
                return `Based on the repository context below, count how many ${intent.target} are in the codebase. Provide the total number and break down by file.`;
            
            case 'explain':
                return `Based on the repository context below, explain how the ${intent.target} works. Include relevant code examples and file references.`;
            
            case 'generate':
                return `Based on the repository context below, generate ${intent.target} for this codebase. Make it specific and actionable.`;
            
            case 'analyze':
                return `Based on the repository context below, analyze the code quality, identify potential bugs, and suggest improvements. Be specific with file names and line numbers.`;
            
            default:
                return `Based on the repository context below, answer the user's question accurately using only the provided context. If the answer isn't in the context, say so.`;
        }
    }
}