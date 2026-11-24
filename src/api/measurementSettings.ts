import { useEffect, useState } from 'react';
import apiClient from './client';

/** One order type's custom measurement sequence (field keys). Empty = use the app default. */
export interface MeasurementOrder {
  orderTypeUid: string;
  orderTypeName: string;
  order: string[];
}

/** Saved measurement sequences for every order type in the current boutique. */
export const getBoutiqueMeasurementOrders = (): Promise<MeasurementOrder[]> =>
  apiClient
    .get<MeasurementOrder[]>('/order-type-measurement-settings/my-boutique')
    .then((r) => r.data);

/**
 * Loads the current boutique's measurement sequences as a map of orderTypeUid -> field-key
 * order. Fetches on mount (so it reflects the active boutique after a switch). Returns an
 * empty map while loading or on error, which callers read as "use the default order".
 */
export function useMeasurementOrderMap(): Record<string, string[]> {
  const [map, setMap] = useState<Record<string, string[]>>({});
  useEffect(() => {
    let active = true;
    getBoutiqueMeasurementOrders()
      .then((list) => {
        if (active) setMap(Object.fromEntries(list.map((o) => [o.orderTypeUid, o.order])));
      })
      .catch(() => {
        /* fall back to default order */
      });
    return () => {
      active = false;
    };
  }, []);
  return map;
}
