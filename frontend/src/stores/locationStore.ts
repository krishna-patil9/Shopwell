import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEMO_LOCATIONS } from '@/mocks/data'
import type { LocationArea } from '@/types/domain'

interface LocationState {
  selectedLocation: LocationArea
  pickerOpen: boolean
  setLocation: (location: LocationArea) => void
  setPickerOpen: (open: boolean) => void
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      selectedLocation: DEMO_LOCATIONS[0],
      pickerOpen: false,
      setLocation: (location) => set({ selectedLocation: location, pickerOpen: false }),
      setPickerOpen: (open) => set({ pickerOpen: open }),
    }),
    {
      name: 'shopwell-location-v1',
      partialize: (state) => ({ selectedLocation: state.selectedLocation }),
    },
  ),
)
