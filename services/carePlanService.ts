import { API_BASE_URL } from '../src/config/api.config';

export interface CarePlanData {
  patient_name: string;
  assessment: string;
  diagnosis: string;
  planning: string;
  implementation: string;
  rationale: string;
  evaluation: string;
  status: string;
}

export interface CarePlan extends CarePlanData {
  id: string;
  created_at: string;
  updated_at: string;
  last_opened: string;
  favorite: boolean;
  archived: boolean;
}

export interface CarePlanResponse {
  status: string;
  message?: string;
  care_plan?: CarePlan;
  care_plans?: CarePlan[];
  total?: number;
  id?: string;
  slots_remaining?: number;
}

class CarePlanService {
  private baseUrl = `${API_BASE_URL}/api/nursing-care-plans`;

  // Add a debug method
  private logRequest(url: string, method: string = 'GET') {
    console.log(`[CarePlanService] ${method} ${url}`);
  }

  async createCarePlan(uid: string, carePlan: CarePlanData): Promise<CarePlanResponse> {
    const url = `${this.baseUrl}/create`;
    this.logRequest(url, 'POST');
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, care_plan: carePlan })
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to create care plan' }));
        throw new Error(error.detail || 'Failed to create care plan');
      }

      return await response.json();
    } catch (error) {
      console.error('Create care plan error:', error);
      throw error;
    }
  }

  async getCarePlans(uid: string, search?: string): Promise<CarePlanResponse> {
    let url = `${this.baseUrl}/list/${uid}`;
    if (search) {
      url += `?search=${encodeURIComponent(search)}`;
    }
    this.logRequest(url);
    
    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to get care plans' }));
        throw new Error(error.detail || 'Failed to get care plans');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Get care plans error:', error);
      // Return empty result instead of throwing to prevent UI crash
      return {
        status: 'error',
        care_plans: [],
        total: 0,
        message: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  async getCarePlan(uid: string, carePlanId: string): Promise<CarePlan> {
    const url = `${this.baseUrl}/${uid}/${carePlanId}`;
    this.logRequest(url);
    
    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to get care plan' }));
        throw new Error(error.detail || 'Failed to get care plan');
      }

      const data = await response.json();
      return data.care_plan;
    } catch (error) {
      console.error('Get care plan error:', error);
      throw error;
    }
  }

  async updateCarePlan(uid: string, carePlanId: string, updates: Partial<CarePlan>): Promise<CarePlan> {
    const url = `${this.baseUrl}/${uid}/${carePlanId}`;
    this.logRequest(url, 'PUT');
    
    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to update care plan' }));
        throw new Error(error.detail || 'Failed to update care plan');
      }

      const data = await response.json();
      return data.care_plan;
    } catch (error) {
      console.error('Update care plan error:', error);
      throw error;
    }
  }

  async autoSave(uid: string, carePlanId: string, data: Partial<CarePlan>): Promise<void> {
    const url = `${this.baseUrl}/auto-save/${uid}/${carePlanId}`;
    this.logRequest(url, 'POST');
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to auto-save' }));
        throw new Error(error.detail || 'Failed to auto-save');
      }
    } catch (error) {
      console.error('Auto-save error:', error);
      throw error;
    }
  }

  async renameCarePlan(uid: string, carePlanId: string, patientName: string): Promise<void> {
    const url = `${this.baseUrl}/${uid}/${carePlanId}/rename`;
    this.logRequest(url, 'POST');
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_name: patientName })
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to rename care plan' }));
        throw new Error(error.detail || 'Failed to rename care plan');
      }
    } catch (error) {
      console.error('Rename care plan error:', error);
      throw error;
    }
  }

  async duplicateCarePlan(uid: string, carePlanId: string): Promise<CarePlan> {
    const url = `${this.baseUrl}/${uid}/${carePlanId}/duplicate`;
    this.logRequest(url, 'POST');
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to duplicate care plan' }));
        throw new Error(error.detail || 'Failed to duplicate care plan');
      }

      const data = await response.json();
      return data.care_plan;
    } catch (error) {
      console.error('Duplicate care plan error:', error);
      throw error;
    }
  }

  async deleteCarePlan(uid: string, carePlanId: string): Promise<void> {
    const url = `${this.baseUrl}/${uid}/${carePlanId}`;
    this.logRequest(url, 'DELETE');
    
    try {
      const response = await fetch(url, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to delete care plan' }));
        throw new Error(error.detail || 'Failed to delete care plan');
      }
    } catch (error) {
      console.error('Delete care plan error:', error);
      throw error;
    }
  }

  async toggleFavorite(uid: string, carePlanId: string): Promise<boolean> {
    const url = `${this.baseUrl}/${uid}/${carePlanId}/toggle-favorite`;
    this.logRequest(url, 'POST');
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to toggle favorite' }));
        throw new Error(error.detail || 'Failed to toggle favorite');
      }

      const data = await response.json();
      return data.favorite;
    } catch (error) {
      console.error('Toggle favorite error:', error);
      throw error;
    }
  }

  async getRecentCarePlans(uid: string, limit: number = 5): Promise<CarePlan[]> {
    const url = `${this.baseUrl}/recent/${uid}?limit=${limit}`;
    this.logRequest(url);
    
    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to get recent care plans' }));
        throw new Error(error.detail || 'Failed to get recent care plans');
      }

      const data = await response.json();
      return data.care_plans || [];
    } catch (error) {
      console.error('Get recent care plans error:', error);
      return [];
    }
  }
}

export const carePlanService = new CarePlanService();