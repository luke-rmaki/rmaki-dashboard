export type HermesSessionSummary = {
	id: string;
	title: string;
	status: 'idle' | 'streaming' | 'waiting' | 'uncertain' | 'failed';
	detail: string;
};

export type ChatTimelineItem =
	| { id: string; kind: 'user'; text: string }
	| { id: string; kind: 'assistant'; text: string; streaming?: boolean }
	| {
			id: string;
			kind: 'tool';
			name: string;
			status: 'starting' | 'generating' | 'complete' | 'failed';
			output?: string;
	  }
	| { id: string; kind: 'status'; text: string; tone?: 'neutral' | 'warning' | 'negative' }
	| {
			id: string;
			kind: 'request';
			request_type: 'approval' | 'clarification';
			question_id?: string;
			title: string;
			detail: string;
			options: Array<{ value: string; label: string; primary?: boolean }>;
	  }
	| {
			id: string;
			kind: 'subagent';
			name: string;
			status: 'queued' | 'running' | 'complete' | 'failed';
			detail: string;
	  };

export type ChatRunState = 'idle' | 'active' | 'waiting_request' | 'uncertain';
export type ChatConnectionState = 'connecting' | 'connected' | 'disconnected';
