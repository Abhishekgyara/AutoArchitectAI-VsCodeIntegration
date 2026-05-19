import { ParsedFile } from './FileMetadata';

export interface ProjectAnalysis {
    name: string;
    rootPath: string;
    totalFiles: number;
    techStack: string[];
    parsedFiles: ParsedFile[];
    fileTypes: Map<string, number>;
    complexityScore: number;
    qualityScore: number;
    bugRisk: 'Low' | 'Medium' | 'High';
    architectureType: string;
    hasAPIs: boolean;
    hasFrontend: boolean;
    hasBackend: boolean;
}