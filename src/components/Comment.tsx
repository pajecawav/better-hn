import { replaceHnPostLinks } from "~/lib/link";
import type { Comment as CommentType } from "~/lib/post";
import { Link } from "./Link";

interface CommentProps {
	comment: CommentType;
	rootId: number;
	parentHref?: string;
	prevId?: number;
	nextId?: number;
}

const commentLink = (id: number) => `#comment-${id}`;

export const Comment = ({ comment, rootId, parentHref, prevId, nextId }: CommentProps) => {
	return (
		<article id={`comment-${comment.id}`} class="comment" data-testid="comment">
			<div class="commentBody" tabindex={-1} data-testid="comment-body">
				<p class={comment.story ? "info threadInfo" : "info"}>
					{comment.user && (
						<Link class="user commentUser" href={`/user/${comment.user}`}>
							{comment.user}
						</Link>
					)}{" "}
					<Link href={commentLink(comment.id)}>{comment.time_ago}</Link>
					{rootId && rootId !== comment.id && (
						<>
							{" | "}
							<Link href={commentLink(rootId)}>root</Link>
						</>
					)}
					{parentHref && (
						<>
							{" | "}
							<Link href={parentHref}>parent</Link>
						</>
					)}
					{comment.story_id && (
						<>
							{" | "}
							<Link href={`/post/${comment.story_id}${commentLink(comment.id)}`}>
								context
							</Link>
						</>
					)}
					{prevId && (
						<>
							{" | "}
							<Link href={commentLink(prevId)}>prev</Link>
						</>
					)}
					{nextId && (
						<>
							{" | "}
							<Link href={commentLink(nextId)}>next</Link>
						</>
					)}
					{" | "}
					<button
						data-testid="comment-toggle"
						onclick={`Comments.toggleComment(${comment.id})`}
					>
						<span class="fold">[–]</span>
						<span class="unfold">[{comment.comments_count + 1} more]</span>
					</button>
					{comment.story && (
						<>
							{" |\u00a0on:\u00a0"}
							<Link href={`/post/${comment.story.id}`}>{comment.story.title}</Link>
						</>
					)}
				</p>

				{comment.dead || comment.deleted ? (
					<div class="content dead">
						<p>[{comment.dead ? "dead" : "deleted"}]</p>
					</div>
				) : (
					comment.content && (
						<div
							class="content"
							dangerouslySetInnerHTML={{
								__html: replaceHnPostLinks(comment.content),
							}}
						/>
					)
				)}
			</div>

			{comment.comments.length > 0 && (
				<div class="repliesContainer">
					<button
						class="foldButton"
						aria-label="Fold comment"
						tabindex={-1}
						onclick={`Comments.toggleComment(${comment.id})`}
					/>
					<div class="replies">
						{comment.comments.map((reply, index) => (
							<Comment
								comment={reply}
								rootId={rootId}
								parentHref={commentLink(comment.id)}
								prevId={comment.comments[index - 1]?.id}
								nextId={comment.comments[index + 1]?.id}
							/>
						))}
					</div>
				</div>
			)}
		</article>
	);
};
