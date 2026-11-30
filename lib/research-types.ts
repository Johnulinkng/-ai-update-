export type EvidenceKind = 'paper' | 'conference' | 'official' | 'viewpoint';
export type ResearchEvidence = {title:string;url:string;date:string;kind:EvidenceKind;note:string};
export type ResearchDimension = {id:string;title:string;question:string;thesis:string;momentum:string;stage:string;signals:string[];implications:string[];limits:string[];watchNext:string[];evidence:ResearchEvidence[]};
export type ResearchEvent = {id:string;title:string;date:string;endDate?:string;status:'已举行'|'即将举行'|'已发布';type:string;summary:string;url:string};
export type ResearchReport = {id:string;kind:'research'|'monthly';date:string;title:string;subtitle:string;period:string;summary:string[];dimensions:ResearchDimension[];events:ResearchEvent[];methodology:string};
export type ReportMeta = Pick<ResearchReport,'id'|'kind'|'date'|'title'|'subtitle'|'period'> & {updatedAt:string;dimensionCount:number;sourceCount:number};
export type DailyMeta = {date:string;title:string;subtitle:string;tags:string[];updatedAt:string};
