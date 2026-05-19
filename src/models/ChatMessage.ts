import { ParsedFile } from './FileMetadata';

export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    context?: ParsedFile[];
}