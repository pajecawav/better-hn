import { createServer } from "node:http";
import { API_URL, post, reply, stories, story, thread, user } from "./data.ts";

const unhandled: string[] = [];

createServer((req, res) => {
	const url = new URL(req.url ?? "/", API_URL);
	let status = 200;
	let body: unknown;

	if (req.method === "GET" && url.pathname === "/__health") {
		body = { ok: true };
	} else if (req.method === "GET" && url.pathname === "/__unhandled") {
		body = unhandled;
	} else if (
		req.method === "GET" &&
		["/news", "/newest", "/ask", "/show"].includes(url.pathname)
	) {
		const offset = Number(url.searchParams.get("offset") ?? 0);
		const limit = Number(url.searchParams.get("limit") ?? 30);
		body = stories.slice(offset, offset + limit);
	} else if (req.method === "GET" && url.pathname === "/item/8863") {
		body = post;
	} else if (req.method === "GET" && url.pathname === "/item/9224") {
		body = { ...thread, story_id: story.id, story };
	} else if (req.method === "GET" && url.pathname === "/item/9272") {
		body = { ...reply, story_id: story.id, story };
	} else if (req.method === "GET" && url.pathname === "/item/11003") {
		body = { ...reply, id: 11003, parent: 8863 };
	} else if (req.method === "GET" && url.pathname === "/item/999999999999") {
		status = 404;
		body = { error: "Item not found" };
	} else if (req.method === "GET" && url.pathname === "/user/pg") {
		body = user;
	} else if (
		req.method === "GET" &&
		["/user/pg/submissions", "/user/pg/comments"].includes(url.pathname)
	) {
		const kind = url.pathname.endsWith("/comments") ? "comments" : "submissions";
		const page = Number(url.searchParams.get("page") ?? 1);
		body = {
			kind,
			page,
			pageSize: 30,
			hasMore: page === 1,
			items:
				kind === "submissions"
					? stories.slice((page - 1) * 30, page * 30)
					: page === 1
						? [{ ...post.comments[0], story_id: post.id, story_title: post.title }]
						: [],
		};
	} else {
		status = 500;
		const message = `Unmocked API request: ${req.method} ${url.pathname}${url.search}`;
		unhandled.push(message);
		console.error(message);
		body = { error: message };
	}

	res.writeHead(status, { "content-type": "application/json" });
	res.end(JSON.stringify(body));
}).listen(Number(new URL(API_URL).port), "127.0.0.1");
