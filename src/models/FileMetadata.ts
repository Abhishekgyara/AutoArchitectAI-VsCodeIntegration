export interface FileMetadata {
    path: string;
    content: string;
    size: number;
    language: string;
    lastModified: number;
}

export interface ParsedFile {
    path: string;
    content: string;
    imports: string[];
    exports: string[];
    functions: string[];
    classes: string[];
    interfaces: string[];
    expressRoutes: { method: string; route: string }[];
    reactComponents: string[];
    lineCount: number;
    complexity: number;
}