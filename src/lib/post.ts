export interface Comment {
	id: number;
	type: "comment";
	parent?: number;
	user?: string | null;
	time: number;
	time_ago: string;
	content: string;
	deleted?: boolean;
	dead?: boolean;
	comments: Comment[];
	comments_count: number;
	url: string;
}

export interface Post {
	id: number;
	type: "link" | "story" | "job" | "poll";
	title: string;
	points: number;
	user: string;
	time: number;
	time_ago: string;
	content?: string;
	url: string;
	domain?: string;
	comments: Comment[];
	comments_count: number;
}
