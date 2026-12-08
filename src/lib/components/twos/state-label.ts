import type { TwosMutationPresentation } from './types';

export function state_label(state: TwosMutationPresentation): string {
	if (state.status === 'pending') return 'Pending';
	if (state.status === 'confirmed') return 'Synced';
	if (state.status === 'conflict') return state.message ?? 'Changed in Twos';
	return state.message ?? 'Not synchronized';
}
