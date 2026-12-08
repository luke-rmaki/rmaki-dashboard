export type TwosViewTask = {
	id: string;
	list_id: string;
	type: 'todo';
	text: string;
	completed: boolean;
	canceled: boolean;
	tags?: string[];
	note?: string;
	url?: string;
	created: string;
	updated: string;
};

export type TwosMutationPresentation = {
	status: 'pending' | 'confirmed' | 'conflict' | 'failed';
	message?: string;
};
