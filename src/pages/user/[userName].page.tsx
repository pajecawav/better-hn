import { definePage } from "@pajecawav/yamf";
import { HTTPError } from "nitro";
import { withServerTiming } from "nitro/h3";
import { $fetch, FetchError } from "ofetch";
import { FeedItem } from "~/components/FeedItem";
import { Link } from "~/components/Link";
import { bhnApiUrl } from "~/lib/api";
import { replaceHnPostLinks } from "~/lib/link";
import { timeAgo } from "~/lib/search";
import { seoHead } from "~/lib/seo";
import { buildPageTitle } from "~/lib/title";
import type { TopicItem } from "~/lib/topic";
import type { User } from "~/lib/user";

type Activity = {
	page: number;
	pageSize: number;
	hasMore: boolean;
} & (
	| { kind: "submissions"; items: TopicItem[] }
	| {
			kind: "comments";
			items: {
				id: number;
				time: number;
				content: string;
				story_id?: number;
				story_title?: string;
			}[];
	  }
);

const activityLabels = { comments: "Comments", submissions: "Submissions" };

const ActivityList = ({
	activity,
	pageLink,
}: {
	activity: Activity;
	pageLink: (page: number) => string;
}) => {
	const { kind, page, pageSize, hasMore } = activity;

	return (
		<>
			{activity.items.length === 0 ? (
				<p>{page === 1 ? `No ${kind} yet.` : `No ${kind} on this page.`}</p>
			) : activity.kind === "submissions" ? (
				<div class="feed">
					{activity.items.map((item, index) => (
						<FeedItem item={item} index={index + 1 + (page - 1) * pageSize} />
					))}
				</div>
			) : (
				<div>
					{activity.items.map(comment => (
						<article class="comment" data-testid="user-comment">
							<p class="info">
								{timeAgo(comment.time)}
								{" | "}
								<Link
									className="activityLink"
									href={
										comment.story_id
											? `/post/${comment.story_id}#comment-${comment.id}`
											: `/post/${comment.id}`
									}
								>
									{comment.story_title || "View discussion"}
								</Link>
							</p>
							<div
								class="content"
								dangerouslySetInnerHTML={{
									__html: replaceHnPostLinks(comment.content),
								}}
							/>
						</article>
					))}
				</div>
			)}
			{(page > 1 || hasMore) && (
				<nav class="activityPages" aria-label={`${activityLabels[kind]} pages`}>
					{page > 1 && <Link href={pageLink(page - 1)}>Previous</Link>}
					{hasMore && <Link href={pageLink(page + 1)}>More...</Link>}
				</nav>
			)}
		</>
	);
};

export default definePage({
	render: async (event, { head }) => {
		const { userName } = event.context.params ?? {};
		const tab = event.url.searchParams.get("tab");
		const activityTab = tab === "submissions" || tab === "comments" ? tab : null;
		const page = Number(event.url.searchParams.get("page") ?? 1);
		if (!userName || (activityTab && (!Number.isSafeInteger(page) || page < 1))) {
			throw new HTTPError({ statusCode: 404, message: "User page not found" });
		}

		const user = await withServerTiming(event, "fetch", async () => {
			try {
				return await $fetch<User>(bhnApiUrl(`/user/${encodeURIComponent(userName)}`));
			} catch (error) {
				if (error instanceof FetchError && error.statusCode === 404) {
					throw new HTTPError({ statusCode: 404, message: "User not found" });
				}
				throw error;
			}
		});

		if (!user) {
			throw new HTTPError({ statusCode: 404, message: "User not found" });
		}

		head.push({ meta: [{ name: "lana-route", content: "/user/:name" }] });
		const profilePath = `/user/${encodeURIComponent(user.id)}`;
		const activityPath = (kind: Activity["kind"], pageNumber = 1) =>
			`${profilePath}?tab=${kind}${pageNumber > 1 ? `&page=${pageNumber}` : ""}`;
		const path = activityTab ? activityPath(activityTab, page) : profilePath;
		const label = activityTab ? activityLabels[activityTab] : "";

		let activity: Activity | undefined;
		let unavailable = false;
		if (activityTab) {
			try {
				activity = await withServerTiming(event, "activity", () =>
					$fetch<Activity>(bhnApiUrl(`${profilePath}/${activityTab}`), {
						query: { page },
						retry: 0,
					}),
				);
			} catch (error) {
				unavailable = error instanceof FetchError && error.statusCode === 503;
			}
		}

		event.res.headers.set(
			"cache-control",
			activityTab && !activity ? "no-store" : "public, max-age=60, stale-while-revalidate=10",
		);

		head.push(
			seoHead({
				title: buildPageTitle(activityTab ? `${label} by ${user.id}` : user.id),
				description: activityTab
					? `${label} by ${user.id} on Hacker News.`
					: `Hacker News profile of ${user.id}: ${user.karma} karma, created ${user.created}.`,
				path,
				ogType: activityTab ? "website" : "profile",
			}),
		);

		return (
			<>
				<div class="user" data-testid="user">
					<h1 class="name" data-testid="user-name">
						{user.id}
					</h1>
					<div class="info">
						<span>Created:</span>
						<span>{user.created}</span>
						<span>Karma:</span>
						<span>{user.karma}</span>
					</div>

					<nav class="links" aria-label="User profile">
						<Link href={profilePath} aria-current={activityTab ? undefined : "page"}>
							profile
						</Link>
						<span aria-hidden="true">/</span>
						<Link
							href={activityPath("submissions")}
							aria-current={activityTab === "submissions" ? "page" : undefined}
						>
							submissions
						</Link>
						<span aria-hidden="true">/</span>
						<Link
							href={activityPath("comments")}
							aria-current={activityTab === "comments" ? "page" : undefined}
						>
							comments
						</Link>
						<span aria-hidden="true">/</span>
						<Link
							href={`https://news.ycombinator.com/favorites?id=${encodeURIComponent(user.id)}`}
						>
							favorites
						</Link>
					</nav>

					{!activityTab && user.about && (
						<div class="about" dangerouslySetInnerHTML={{ __html: user.about }} />
					)}
				</div>
				{activityTab && (
					<section aria-label={label}>
						{activity ? (
							<ActivityList
								activity={activity}
								pageLink={page => activityPath(activityTab, page)}
							/>
						) : (
							<p>
								{unavailable
									? `${label} are temporarily unavailable.`
									: `Couldn’t load ${activityTab}.`}{" "}
								<Link className="activityLink" href={path}>
									Try again
								</Link>
							</p>
						)}
					</section>
				)}
			</>
		);
	},
});
