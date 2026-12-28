import membersData from '../content/members.json';

export type Member = {
  name: string;
  role: string;
  grade?: string;
  focus?: string;
  initials: string;
  pilot?: boolean;
  hue: number;
  note?: string;
};

export type Department = {
  id: string;
  name: string;
  nameEn: string;
  kind: 'department' | 'group';
  parent: 'team';
  lead: string;
  leadLabel: string;
  deputy?: string;
  tagline: string;
  description: string;
  duties: string[];
  skills: string[];
  quota: string;
  hue: number;
};

export type OrgUnit = {
  name: string;
  nameEn: string;
  lead: string;
  deputy?: string;
  note: string;
};

export type OrgGroup = {
  name: string;
  nameEn: string;
  members: string[];
  note: string;
};

export type Org = {
  team: {
    name: string;
    nameEn: string;
    note: string;
    captain: string;
    groups: OrgGroup[];
  };
};

// 数据源：src/content/members.json（由 /cms 可视化编辑器维护）
export const leadership = membersData.leadership as Member[];
export const departments = membersData.departments as unknown as Department[];
export const supporters = membersData.supporters as Member[];
export const org = membersData.org as unknown as Org;

// 兼容旧页面的别名：招新方向与团队页共用同一份部门数据
export const groups = departments;
