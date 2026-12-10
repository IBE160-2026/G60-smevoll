// Norwegian building names, the only place they live. Imports nothing.
// Forms: display («Stabbur»), indefinite lower case («stabbur»), definite («stabburet»).

export const BUILDING_NAMES = Object.freeze({
  1: Object.freeze({ display: 'Stabbur', indefinite: 'stabbur', definite: 'stabburet' }),
  2: Object.freeze({ display: 'Naust', indefinite: 'naust', definite: 'naustet' }),
  3: Object.freeze({ display: 'Våningshus', indefinite: 'våningshus', definite: 'våningshuset' }),
  4: Object.freeze({ display: 'Låve', indefinite: 'låve', definite: 'låven' }),
  5: Object.freeze({ display: 'Fyr', indefinite: 'fyr', definite: 'fyret' }),
  6: Object.freeze({ display: 'Brygge', indefinite: 'brygge', definite: 'brygga' }),
});

// form: 'display' | 'indefinite' | 'definite'. Unknown type or form gives undefined.
export function buildingName(type, form) {
  const names = Object.hasOwn(BUILDING_NAMES, type) ? BUILDING_NAMES[type] : undefined;
  return names && Object.hasOwn(names, form) ? names[form] : undefined;
}
