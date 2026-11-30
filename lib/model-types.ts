export type ModelRelease = {
 id:string;kind:'model-release';model:string;family:string;vendor:string;
 eventDate:string;dateBasis:'发布日'|'首次核实日'|'材料更新日';checkedAt:string;
 eventType:'新模型'|'版本迭代'|'开放权重'|'系统卡更新';
 availability:'公开可用'|'逐步开放'|'受限访问'|'研究预览';modalities:string[];
 summary:string;changes:string[];useCases:string[];limits:string[];previousModel:string;
 comparison:{capability:string;access:string;cost:string;evidence:string};
 sources:{title:string;url:string;date:string}[];
};
export type ModelMeta=Pick<ModelRelease,'id'|'model'|'family'|'vendor'|'eventDate'|'dateBasis'|'checkedAt'|'eventType'|'availability'|'modalities'|'summary'> & {updatedAt:string};
