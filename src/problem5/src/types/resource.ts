export interface Resource {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface CreateResourceDto {
  name: string;
  description?: string;
  status?: 'active' | 'inactive';
}

export interface UpdateResourceDto {
  name?: string;
  description?: string;
  status?: 'active' | 'inactive';
}

export interface ResourceFilter {
  name?: string;
  status?: 'active' | 'inactive';
  limit?: number;
  offset?: number;
}
