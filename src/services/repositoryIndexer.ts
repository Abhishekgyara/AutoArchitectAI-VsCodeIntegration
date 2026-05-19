import { FileScanner } from './fileScanner';
import { ParserService } from './parserService';
import { ParsedFile } from '../models/FileMetadata';

export class RepositoryIndexer {
    private static instance: RepositoryIndexer;
    private index: ParsedFile[] = [];
    private isIndexing: boolean = false;
    
    static getInstance(): RepositoryIndexer {
        if (!this.instance) {
            this.instance = new RepositoryIndexer();
        }
        return this.instance;
    }
    
    async buildIndex(showProgress: boolean = true): Promise<ParsedFile[]> {
        if (this.isIndexing) {
            console.log('Indexing already in progress');
            return this.index;
        }
        
        this.isIndexing = true;
        
        try {
            const files = await FileScanner.scanRepository();
            
            if (showProgress) {
                console.log(`Indexing ${files.length} files...`);
            }
            
            this.index = files.map(file => 
                ParserService.parseFile(file.path, file.content)
            );
            
            console.log(`Index built with ${this.index.length} files`);
            return this.index;
        } finally {
            this.isIndexing = false;
        }
    }
    
    getIndex(): ParsedFile[] {
        return this.index;
    }
    
    getFileByPath(path: string): ParsedFile | undefined {
        return this.index.find(f => f.path === path);
    }
    
    getFilesByFolder(folder: string): ParsedFile[] {
        return this.index.filter(f => f.path.includes(`/${folder}/`) || f.path.includes(`\\${folder}\\`));
    }
    
    getFilesByType(type: string): ParsedFile[] {
        return this.index.filter(f => f.path.endsWith(`.${type}`));
    }
    
    searchFiles(query: string): ParsedFile[] {
        const lowerQuery = query.toLowerCase();
        return this.index.filter(f => 
            f.path.toLowerCase().includes(lowerQuery) ||
            f.classes.some(c => c.toLowerCase().includes(lowerQuery)) ||
            f.functions.some(fn => fn.toLowerCase().includes(lowerQuery))
        );
    }
    
    getStats() {
        const totalFiles = this.index.length;
        const totalFunctions = this.index.reduce((sum, f) => sum + f.functions.length, 0);
        const totalClasses = this.index.reduce((sum, f) => sum + f.classes.length, 0);
        const totalRoutes = this.index.reduce((sum, f) => sum + f.expressRoutes.length, 0);
        const totalComponents = this.index.reduce((sum, f) => sum + f.reactComponents.length, 0);
        const avgComplexity = this.index.reduce((sum, f) => sum + f.complexity, 0) / totalFiles;
        
        return {
            totalFiles,
            totalFunctions,
            totalClasses,
            totalRoutes,
            totalComponents,
            avgComplexity
        };
    }
}