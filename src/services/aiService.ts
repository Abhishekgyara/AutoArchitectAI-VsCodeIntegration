import axios from 'axios';

export class AIService {
    private static readonly OLLAMA_URL = 'http://localhost:11434/api/generate';
    private static model: string = 'tinyllama'; // Better for code
    
    static async setModel(model: string) {
        this.model = model;
    }
    
    static async generateResponse(prompt: string): Promise<string> {
        try {
            const response = await axios.post(this.OLLAMA_URL, {
                model: this.model,
                prompt: prompt,
                stream: false,
                options: {
                    num_predict: 1000,
                    temperature: 0.3,
                    top_k: 40,
                    top_p: 0.9
                }
            });
            
            return response.data.response;
        } catch (error) {
            console.error('AI Service error:', error);
            return "⚠️ AI service unavailable. Please ensure Ollama is running with: `ollama serve`";
        }
    }
    
    static async analyzeCodeQuality(files: any[]): Promise<string> {
        const prompt = `Analyze the following codebase and provide:
1. Overall quality score (0-100)
2. Top 3 issues found
3. Specific recommendations for improvement

Codebase summary:
- Total files: ${files.length}
- Total functions: ${files.reduce((sum, f) => sum + f.functions.length, 0)}
- Total classes: ${files.reduce((sum, f) => sum + f.classes.length, 0)}
- Average complexity: ${(files.reduce((sum, f) => sum + f.complexity, 0) / files.length).toFixed(1)}

Provide a concise, actionable analysis.`;
        
        return await this.generateResponse(prompt);
    }
    
    static async generateTests(file: any): Promise<string> {
    const prompt = `Generate SPECIFIC, WORKING unit tests for this ${file.path} file.

File content:
${file.content.substring(0, 3000)}

Requirements:
1. Use the appropriate testing framework (pytest for Python, Jest for JavaScript)
2. Write ACTUAL test code, not just descriptions
3. Include imports and setup code
4. Test the main functions with realistic inputs
5. Include edge cases and error handling

Example format for Python:
\`\`\`python
import pytest
from your_module import function_name

def test_function_normal_case():
    result = function_name("valid_input")
    assert result == expected_output

def test_function_edge_case():
    with pytest.raises(ValueError):
        function_name("")
\`\`\`

Generate the complete test file content:`;

    return await this.generateResponse(prompt);
}
    
    static async explainCode(file: any, lineNumber?: number): Promise<string> {
        let snippet = file.content;
        if (lineNumber) {
            const lines = file.content.split('\n');
            snippet = lines.slice(Math.max(0, lineNumber - 10), lineNumber + 10).join('\n');
        }
        
        const prompt = `Explain this code from ${file.path}:

\`\`\`
${snippet}
\`\`\`

Provide:
1. What this code does
2. Key functions/classes
3. Dependencies
4. Potential improvements`;

        return await this.generateResponse(prompt);
    }
}