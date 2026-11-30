export type MetricId='coding'|'agentic'|'reasoning'|'swe'|'research'|'data-analysis'|'overall';
export type BenchmarkScore={value:number;unit:'%';benchmark:string;version:string;sourceUrl:string;dataUrl:string;reportedModel:string;configuration:string;evaluatedAt?:string;providerId:string;note?:string};
export type BenchmarkMetric={id:MetricId;label:string;description:string;benchmark:string;providerId:string;higherIsBetter:true};
export type BenchmarkProvider={id:string;name:string;status:'live'|'cached'|'unavailable';url:string;dataUrl:string;fetchedAt:string;dataDate?:string;message:string;license?:string};
export type BenchmarkModel={id:string;name:string;vendor?:string;kind:'model'|'agent';scores:Partial<Record<MetricId,BenchmarkScore>>};
export type BenchmarkResponse={fetchedAt:string;providers:BenchmarkProvider[];metrics:BenchmarkMetric[];models:BenchmarkModel[];methodology:string[]};
