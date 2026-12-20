import { definePage } from "@pajecawav/yamf";
import { HTTPError } from "nitro";
import { withServerTiming } from "nitro/h3";
import { $fetch } from "ofetch";
import { Comment } from "~/components/Comment";
import { Link } from "~/components/Link";
import { bhnApiUrl } from "~/lib/api";
import { replaceHnPostLinks } from "~/lib/link";
import type { Comment as CommentItem, Post } from "~/lib/post";
import { htmlToText, jsonLdScript, postJsonLd, seoHead } from "~/lib/seo";
import { buildPageTitle } from "~/lib/title";
import type { TopicItem } from "~/lib/topic";

const PostHeader = ({ post, content }: { post: TopicItem; content?: string }) => {
	const discussion = `/post/${post.id}`;
	const url = post.url && /^https?:\/\//i.test(post.url) ? post.url : discussion;
	return (
		<div class="post" data-testid="post">
			<article class="item">
				<Link href={url}>
					<h1 class="title" data-testid="post-title">
						{post.title}
					</h1>
					{post.domain && <span class="domain"> ({post.domain})</span>}
				</Link>

				<p class="info">
					{typeof post.points === "number" && <>{post.points} points </>}
					{post.user && (
						<>
							by <Link href={`/user/${post.user}`}>{post.user}</Link>{" "}
						</>
					)}
					{post.time_ago} |{" "}
					<Link href={discussion}>
						{post.comments_count}&nbsp;
						{post.comments_count === 1 ? "comment" : "comments"}
					</Link>
				</p>

				{content && (
					<div
						class="content"
						dangerouslySetInnerHTML={{ __html: replaceHnPostLinks(content) }}
					/>
				)}
			</article>
		</div>
	);
};

export default definePage({
	render: async (event, { head }) => {
		const postId = Number(event.context.params?.postId);

		if (Number.isNaN(postId)) {
			throw new HTTPError({ statusCode: 404, message: "Post not found" });
		}

		event.res.headers.set("cache-control", "public, max-age=60, stale-while-revalidate=10");

		const item = await withServerTiming(event, "fetch", () =>
			$fetch<Post | CommentItem>(bhnApiUrl(`/item/${postId}`)),
		);

		if (!item?.id || (item.type !== "comment" && !item.title)) {
			throw new HTTPError({ statusCode: 404, message: "Post not found" });
		}

		if (item.type === "comment") {
			const title = item.user ? `Comment by ${item.user}` : "Comment";
			head.push(
				seoHead({
					title: buildPageTitle(item.story ? `${title} on ${item.story.title}` : title),
					description:
						item.deleted || item.dead || !item.content
							? title
							: htmlToText(item.content).slice(0, 160),
					path: `/post/${item.id}`,
				}),
			);

			return (
				<>
					{item.story && <PostHeader post={item.story} />}
					<Comment
						comment={item}
						rootId={item.id}
						parentHref={item.parent ? `/post/${item.parent}` : undefined}
					/>
				</>
			);
		}

		const post = item;
		const publishedTime = new Date(post.time * 1000).toISOString();
		const stats = [
			typeof post.points === "number" && `${post.points} points`,
			`${post.comments_count} ${post.comments_count === 1 ? "comment" : "comments"}`,
		]
			.filter(Boolean)
			.join(" · ");
		const description = [
			stats,
			post.content
				? htmlToText(post.content).slice(0, 160)
				: `Discussion of "${post.title}" on Hacker News`,
		].join(" — ");

		head.push(
			seoHead({
				title: buildPageTitle(post.title),
				description,
				path: `/post/${post.id}`,
				ogType: "article",
				publishedTime,
			}),
		);

		head.push({
			script: [
				{
					type: "application/ld+json",
					innerHTML: jsonLdScript(postJsonLd(post, post.comments_count)),
				},
			],
		});

		return (
			<>
				<PostHeader post={post} content={post.content} />

				{post.comments.map((comment, index) => (
					<Comment
						comment={comment}
						rootId={comment.id}
						prevId={post.comments[index - 1]?.id}
						nextId={post.comments[index + 1]?.id}
					/>
				))}
			</>
		);
	},
});
