import api from '../../lib/api';

export interface Country { id: number; name: string }
export interface State   { id: number; countryId: number; name: string; isActive: boolean }
export interface City    { id: number; stateId: number; name: string; isActive: boolean }

const base = '/api/admin/geo';

export const geoApi = {
  countries: () => api.get<{ countries: Country[] }>(`${base}/countries`).then(r => r.data.countries),
  states:    () => api.get<{ states: State[] }>(`${base}/states`).then(r => r.data.states),
  cities:    () => api.get<{ cities: City[] }>(`${base}/cities`).then(r => r.data.cities),

  addState:    (data: { countryId: number; name: string }) => api.post<{ state: State }>(`${base}/states`, data).then(r => r.data.state),
  updateState: (id: number, data: { name: string; isActive: boolean }) => api.put(`${base}/states/${id}`, data),
  addCity:     (data: { stateId: number; name: string }) => api.post(`${base}/cities`, data),
  updateCity:  (id: number, data: { name: string; isActive: boolean }) => api.put(`${base}/cities/${id}`, data),
};
