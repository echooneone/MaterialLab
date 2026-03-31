// 分类类型
export interface Category {
  id: string;
  name: string;
  nameZh: string;
  description: string;
  descriptionEn: string;
  bgColor: string;
  texture: string;
  image: string;
  createdAt: string;
  updatedAt: string;
  materials?: MaterialSummary[];
}

export interface MaterialSummary {
  id: string;
  name: string;
  nameZh: string;
}

// 材料图片
export interface MaterialImage {
  id: string;
  path: string;
  materialId: string;
  createdAt: string;
}

// 特性项
export interface CharacteristicItem {
  key: string;
  title: string;
  titleEn: string;
  value: string;
  valueEn: string;
}

// 技术参数项
export interface TechnicalParameterItem {
  key: string;
  title: string;
  titleEn: string;
  value: string;
  valueEn: string;
  unit?: string;
  unitEn?: string;
}

// 工艺段落
export interface ProcessContent {
  type: string;
  title: string;
  titleEn: string;
  content: string[];
  contentEn: string[];
}

export interface ProcessSection {
  id: string;
  title: string;
  titleEn: string;
  content: ProcessContent[];
}

// 应用场景
export interface ApplicationScenario {
  category: string;
  categoryEn: string;
  description: string;
  descriptionEn: string;
}

// 材料完整类型
export interface Material {
  id: string;
  name: string;
  nameZh: string;
  categoryId: string;
  category?: Category;
  description: string;
  descriptionEn: string;
  bgColor: string;
  textureGradient: string;
  inStock: boolean;
  characteristics: { items: CharacteristicItem[] };
  technicalParameters: { items: TechnicalParameterItem[] };
  customProcessSections: ProcessSection[];
  applicationScenarios: ApplicationScenario[];
  images: MaterialImage[];
  createdAt: string;
  updatedAt: string;
}
