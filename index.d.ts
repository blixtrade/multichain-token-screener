export declare const CHAIN_ALIASES: Record<string, string>;
export declare function normalizeChain(c?: string): string | null;
export declare function normalizePair(p: Record<string, any>, now?: number): Record<string, any>;
export declare function filterAndSort(rows: Array<Record<string, any>>, opts?: Record<string, any>): Array<Record<string, any>>;
export declare function getTrending(opts?: Record<string, any>): Promise<Array<Record<string, any>>>;
export declare function searchTokens(query: string, opts?: Record<string, any>): Promise<Array<Record<string, any>>>;
export declare function getTokenPairs(address: string, opts?: Record<string, any>): Promise<Array<Record<string, any>>>;
export declare function createMcpHandler(opts: Record<string, any>): (msg: Record<string, any>) => Promise<Record<string, any> | null>;
export declare function startMcpServer(opts: Record<string, any>): void;
