import * as vscode from 'vscode';
import * as path from 'path';
import { FileMetadata } from '../models/FileMetadata';

export class FileScanner {
    private static readonly SUPPORTED_EXTENSIONS = [
        'ts', 'tsx', 'js', 'jsx', 'py', 'java', 
        'go', 'rs', 'php', 'cpp', 'c', 'h', 'hpp'
    ];
    
    private static readonly EXCLUDED_PATTERNS = [
        '**/node_modules/**',
        '**/dist/**',
        '**/build/**',
        '**/.git/**',
        '**/coverage/**',
        '**/out/**',
        '**/target/**',
        '**/venv/**',
        '**/env/**',
        '**/__pycache__/**'
    ];

    static async scanRepository(): Promise<FileMetadata[]> {
        const files = await vscode.workspace.findFiles(
            `**/*.{${this.SUPPORTED_EXTENSIONS.join(',')}}`,
            `{${this.EXCLUDED_PATTERNS.join(',')}}`
        );

        const results: FileMetadata[] = [];
        
        for (const file of files) {
            try {
                const bytes = await vscode.workspace.fs.readFile(file);
                const content = Buffer.from(bytes).toString('utf8');
                const stats = await vscode.workspace.fs.stat(file);
                
                results.push({
                    path: file.fsPath,
                    content,
                    size: bytes.length,
                    language: path.extname(file.fsPath).slice(1),
                    lastModified: stats.mtime
                });
            } catch (err) {
                console.error(`Error reading file ${file.fsPath}:`, err);
            }
        }
        
        return results;
    }
    
    static async getFileContent(filePath: string): Promise<string | null> {
        try {
            const uri = vscode.Uri.file(filePath);
            const bytes = await vscode.workspace.fs.readFile(uri);
            return Buffer.from(bytes).toString('utf8');
        } catch (err) {
            return null;
        }
    }
}