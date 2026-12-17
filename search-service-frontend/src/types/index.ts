export interface Site {
  _id: string;
  name: string;
  rootUrl: string;
  maxDepth: number;
  frequency: string;
  isEnabled?: boolean;
  isArchived?: boolean;
  documentExtractor: string;
  pageResolver?: string;
  linkedPageFailurePolicy?: 'FAILED' | 'COMPLETED';
  createdAt: string;
}

export interface Snapshot {
  _id: string;
  siteId: string;
  status: 'RUN' | 'RUNNING' | 'STOP' | 'COMPLETED' | 'FAILED';
  errorMessage?: string;
  pageErrors?: { url: string; message: string }[];
  pagesVisited: number;
  documentsExtracted: number;
  createdAt: string;
}

export interface ExtractedDocument {
  _id: string;
  snapshotId: string;
  siteId: string;
  url: string;
  depth: any;
  data: Record<string, any>;
  createdAt: string;
}

export interface PaginatedDocuments {
  total: number;
  page: number;
  limit: number;
  items: ExtractedDocument[];
}
