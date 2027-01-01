import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, MapPinOff, Pencil, Plus, Store } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorNote } from '../../components/common/ErrorNote';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/button';
import { usePermission } from '../../hooks/usePermission';
import { darkStoreApi, type DarkStore } from '../dark-stores/api';
import { serverMessage } from '../../lib/utils';
import { geoApi, type City, type Country, type State } from './api';

const KEY = ['areas'];
const NEW_STATE = 'new';
const message = (e: unknown) => serverMessage(e, 'Could not save. Try again.');

// ── Add a city, and its state too when it is a new one ─────

function AddCityModal({ states, countries, stateId, onClose, onSaved }: {
  states: State[]; countries: Country[]; stateId?: number; onClose: () => void; onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [state, setState] = useState(String(stateId ?? states[0]?.id ?? NEW_STATE));
  const [newState, setNewState] = useState('');
  const [country, setCountry] = useState(String(countries[0]?.id ?? ''));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setSaving(true); setError('');
    let createdState = false;
    try {
      let id = Number(state);
      if (state === NEW_STATE) {
        const typed = newState.trim();
        // Typing a state that is already there uses it instead of failing.
        const existing = states.find(s => s.name.toLowerCase() === typed.toLowerCase() && s.countryId === Number(country));
        id = existing?.id ?? (await geoApi.addState({ countryId: Number(country), name: typed })).id;
        createdState = !existing;
      }
      await geoApi.addCity({ stateId: id, name: name.trim() });
      onSaved(); onClose();
    } catch (e) {
      setError(message(e));
      // The state was saved but the city was not: reload, so a second try finds the state.
      if (createdState) onSaved();
      setSaving(false);
    }
  };

  return (
    <Modal title="Add City" submitLabel="Add City" onClose={onClose} onSubmit={save} saving={saving} error={error}>
      <label className="field-label">City
        <input className="field" value={name} onChange={e => setName(e.target.value)} required maxLength={100} pattern=".*\S.*" autoFocus />
      </label>
      <label className="field-label">State
        <select className="field" value={state} onChange={e => setState(e.target.value)}>
          {states.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          <option value={NEW_STATE}>+ New state</option>
        </select>
      </label>
      {state === NEW_STATE && <>
        <label className="field-label">New state name
          <input className="field" value={newState} onChange={e => setNewState(e.target.value)} required maxLength={100} pattern=".*\S.*" />
        </label>
        {countries.length > 1 && (
          <label className="field-label">Country
            <select className="field" value={country} onChange={e => setCountry(e.target.value)}>
              {countries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}
      </>}
    </Modal>
  );
}

// ── Rename a city or state, or hide it ─────────────────────

type Editing = { kind: 'City' | 'State'; item: City | State };

function EditModal({ kind, item, onClose, onSaved }: Editing & { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(item.name);
  const [isActive, setIsActive] = useState(item.isActive);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setSaving(true); setError('');
    try {
      const data = { name: name.trim(), isActive };
      await (kind === 'City' ? geoApi.updateCity(item.id, data) : geoApi.updateState(item.id, data));
      onSaved(); onClose();
    } catch (e) { setError(message(e)); setSaving(false); }
  };

  return (
    <Modal title={`Edit ${kind}`} onClose={onClose} onSubmit={save} saving={saving} error={error}>
      <label className="field-label">{kind}
        <input className="field" value={name} onChange={e => setName(e.target.value)} required maxLength={100} pattern=".*\S.*" autoFocus />
      </label>
      {/* All this flag does: the store form stops offering it. Stores already there keep delivering. */}
      <label className="flex min-h-[2.5rem] cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
        <input type="checkbox" className="h-4 w-4 accent-primary" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
        Show when adding a store
      </label>
    </Modal>
  );
}

// ── Page ───────────────────────────────────────────────────

function StoreLink({ store }: { store: DarkStore }) {
  return (
    <Link to={`/dark-stores/${store.id}`}
      className="flex min-h-[2.25rem] min-w-0 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition-colors hover:border-primary hover:text-primary-dark">
      <Store size={16} className="shrink-0 text-slate-500" aria-hidden="true" />
      <span className="truncate">{store.name}</span>
      {store.isActive
        ? <span className="shrink-0 text-slate-500">{Number(store.radius)} km</span>
        : <StatusBadge status="inactive" />}
    </Link>
  );
}

/** Where we deliver: each state with its cities, each city with its stores. */
export default function GeoMastersPage() {
  const { can } = usePermission();
  const canEdit = can('dark_stores.edit');
  const queryClient = useQueryClient();
  const [addTo, setAddTo] = useState<{ stateId?: number } | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);

  const { data, isError, refetch } = useQuery({
    queryKey: KEY,
    staleTime: 0,
    queryFn: async () => {
      const [countries, states, cities, stores] = await Promise.all([
        geoApi.countries(), geoApi.states(), geoApi.cities(), darkStoreApi.getAll(),
      ]);
      return { countries, states, cities, stores };
    },
  });
  const reload = () => queryClient.invalidateQueries({ queryKey: KEY });

  const cityIds = new Set(data?.cities.map(c => c.id));
  const unplaced = data?.stores.filter(s => !s.cityId || !cityIds.has(s.cityId)) ?? [];

  return (
    <div>
      <PageHeader title="Areas" action={canEdit && data && (
        <Button onClick={() => setAddTo({})}><Plus size={16} aria-hidden="true" /> Add City</Button>
      )} />

      {isError && !data && <ErrorNote onRetry={() => refetch()}>Areas did not load</ErrorNote>}
      {!data && !isError && <div className="card h-48 animate-pulse bg-slate-50" role="status" aria-label="Loading" />}
      {data && !data.states.length && !unplaced.length && <div className="card"><EmptyState icon={MapPin} text="No cities yet" /></div>}

      {data && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {data.states.map(state => {
            const cities = data.cities.filter(c => c.stateId === state.id);
            return (
              <Card key={state.id} title={state.name} icon={MapPin} flush action={<>
                {!state.isActive && <StatusBadge status="Hidden" />}
                {canEdit && <>
                  <Button variant="outline" size="sm" className="px-2" aria-label={`Edit ${state.name}`} title="Edit state" onClick={() => setEditing({ kind: 'State', item: state })}>
                    <Pencil size={16} aria-hidden="true" />
                  </Button>
                  <Button variant="outline" size="sm" aria-label={`Add city in ${state.name}`} onClick={() => setAddTo({ stateId: state.id })}>
                    <Plus size={16} aria-hidden="true" /> City
                  </Button>
                </>}
              </>}>
                {!cities.length ? <EmptyState icon={MapPin} text="No cities" /> : cities.map(city => {
                  const stores = data.stores.filter(s => s.cityId === city.id);
                  return (
                    <div key={city.id} className="list-row flex-wrap">
                      <div className="flex w-full min-w-0 items-center gap-2">
                        <h3 className="min-w-0 truncate font-bold text-slate-900">{city.name}</h3>
                        {!city.isActive && <StatusBadge status="Hidden" />}
                        {canEdit && (
                          <Button variant="outline" size="sm" className="ml-auto px-2" aria-label={`Edit ${city.name}`} title="Edit city" onClick={() => setEditing({ kind: 'City', item: city })}>
                            <Pencil size={16} aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                      <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
                        {stores.map(s => <StoreLink key={s.id} store={s} />)}
                        {!stores.length && <span className="text-slate-500">No store</span>}
                        {canEdit && city.isActive && state.isActive && (
                          <Link to={`/dark-stores?addIn=${city.id}`} className="flex min-h-[2.25rem] items-center gap-1.5 px-2 text-sm font-semibold text-primary-dark hover:underline">
                            <Plus size={16} aria-hidden="true" /> Add store
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </Card>
            );
          })}

          {unplaced.length > 0 && (
            <Card title="Stores without a city" icon={MapPinOff}>
              <div className="flex flex-wrap gap-2">{unplaced.map(s => <StoreLink key={s.id} store={s} />)}</div>
            </Card>
          )}
        </div>
      )}

      {addTo && data && <AddCityModal states={data.states} countries={data.countries} stateId={addTo.stateId} onClose={() => setAddTo(null)} onSaved={reload} />}
      {editing && <EditModal {...editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </div>
  );
}
