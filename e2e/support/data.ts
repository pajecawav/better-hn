import type { Comment, Post } from "../../src/lib/post";
import type { TopicItem } from "../../src/lib/topic";
import type { User } from "../../src/lib/user";

export const APP_URL = "http://localhost:3100";
export const API_URL = "http://127.0.0.1:3101";
export const NOW = Date.parse("2026-12-01T12:00:00Z");

export const user: User = {
	id: "pg",
	created_time: 1170000000,
	created: "19 years ago",
	karma: 1000,
	about: "<p>Bug fixer.</p>",
};

const comment = (id: number): Comment => ({
	id,
	type: "comment",
	user: "pg",
	time: NOW / 1000 - 3600,
	time_ago: "1 hour ago",
	content: "<p>A useful tool should be simple.</p><p>Details make the difference.</p>",
	comments: [],
	comments_count: 0,
	url: `/item?id=${id}`,
});

export const reply: Comment = {
	...comment(9272),
	parent: 9224,
	user: "dhouston",
};

export const thread: Comment = {
	...comment(9224),
	parent: 8863,
	user: "BrandonM",
	content: "<p>I have a few qualms with this app:",
	comments: [reply],
	comments_count: 1,
};

export const story = {
	id: 8863,
	type: "link" as const,
	title: "My YC app: Dropbox - Throw away your USB drive",
	points: 100,
	user: "pg",
	time: 1175714200,
	time_ago: "19 years ago",
	url: "https://example.com/dropbox",
	domain: "example.com",
	comments_count: 28,
};

export const post: Post = {
	...story,
	comments: [
		thread,
		...Array.from({ length: 15 }, (_, i) => comment(10100 + i)),
		comment(11003),
		...Array.from({ length: 10 }, (_, i) => comment(12000 + i)),
	],
};

export const stories: TopicItem[] = Array.from({ length: 60 }, (_, i) => ({
	id: 20000 + i,
	title: `Small web tools ${i + 1}`,
	points: 100 - i,
	user: "pg",
	time: NOW / 1000 - (i + 1) * 3600,
	time_ago: `${i + 1} hours ago`,
	comments_count: 2,
	type: "story",
	url: `https://example.com/story-${i + 1}`,
	domain: "example.com",
}));

const searchHits = [
	...stories.map(story => ({
		objectID: String(story.id),
		title: story.title,
		url: story.url,
		author: story.user,
		points: story.points,
		num_comments: story.comments_count,
		created_at_i: story.time,
	})),
	...stories.map((story, i) => ({
		objectID: String(30000 + i),
		title: `Rust tools ${i + 1}`,
		url: `https://example.com/rust-${i + 1}`,
		author: "pg",
		points: i + 1,
		num_comments: 3,
		created_at_i: story.time,
	})),
	{
		objectID: String(post.id),
		title: post.title,
		url: post.url,
		author: post.user,
		points: post.points,
		num_comments: post.comments_count,
		created_at_i: post.time,
	},
];

/** Only the API contract used by these tests, not a replacement search engine. */
export const searchResponse = (url: URL) => {
	if (!["/api/v1/search", "/api/v1/search_by_date"].includes(url.pathname)) {
		throw new Error(`Unmocked search endpoint: ${url.pathname}`);
	}
	const query = url.searchParams.get("query") ?? "";
	let hits = searchHits.filter(hit => hit.title?.toLowerCase().includes(query.toLowerCase()));
	for (const tag of (url.searchParams.get("tags") ?? "").split(",")) {
		if (tag === "story") {
			continue;
		}
		if (tag === "story_8863") {
			hits = hits.filter(hit => hit.objectID === "8863");
		} else {
			throw new Error(`Unmocked search tag: ${tag}`);
		}
	}
	for (const filter of (url.searchParams.get("numericFilters") ?? "")
		.split(",")
		.filter(Boolean)) {
		const match = /^created_at_i>(\d+)$/.exec(filter);
		if (!match) {
			throw new Error(`Unmocked search filter: ${filter}`);
		}
		hits = hits.filter(hit => (hit.created_at_i ?? 0) > Number(match[1]));
	}
	if (url.pathname === "/api/v1/search_by_date") {
		hits.sort((a, b) => (b.created_at_i ?? 0) - (a.created_at_i ?? 0));
	} else {
		hits.sort((a, b) => (b.points ?? 0) - (a.points ?? 0));
	}
	const page = Number(url.searchParams.get("page") ?? 0);
	const hitsPerPage = Number(url.searchParams.get("hitsPerPage") ?? 30);
	return {
		hits: hits.slice(page * hitsPerPage, (page + 1) * hitsPerPage).map(hit => ({
			objectID: hit.objectID,
			title: hit.title,
			url: hit.url,
			author: hit.author,
			points: hit.points,
			num_comments: hit.num_comments,
			created_at_i: hit.created_at_i,
			_highlightResult: {
				title: {
					value: query
						? (hit.title ?? "").replace(
								new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
								"<em>$&</em>",
							)
						: (hit.title ?? ""),
					matchLevel: query ? "full" : "none",
					matchedWords: query ? [query] : [],
				},
			},
		})),
		nbHits: hits.length,
		page,
		nbPages: Math.ceil(hits.length / hitsPerPage),
		hitsPerPage,
	};
};
