import { useState, useContext } from "react";
import API from "../../config/api";
import { formatDate } from "../../utils/formatDate";
import "./CommentCard.css";
import { AuthContext } from "../../context/AuthContext";
import { CDN_BASE_URL } from "../../utils/constants";

const MAX_DEPTH = 4;

const CommentCard = ({ comment, allComments, refresh, depth = 1 }) => {
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState("");

  const { authData } = useContext(AuthContext);

  // Spring Boot response field: profilePicture
  const profilepicUrl = comment.user?.profilePicture
    ? `${CDN_BASE_URL}/${comment.user.profilePicture}`
    : "/images/fallback-thumbnail.jpg";

  // Spring Boot response field: parentId
  const replies = allComments
    .filter((c) => c.parentId === comment.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const handleLike = async () => {
    if (!authData?.isLoggedIn) {
      alert("Please login to like comments.");
      return;
    }

    try {
      await API.post(`/comments/${comment.id}/like`);
      refresh();
    } catch (err) {
      console.error("Like failed", err);
    }
  };

  const handleReply = async () => {
    if (!authData?.isLoggedIn) {
      alert("Please login to reply comments.");
      return;
    }

    if (!replyText.trim()) return;

    // Spring Boot response field: id
    let parentToSend = comment.id;

    if (depth >= MAX_DEPTH) {
      parentToSend = comment.parentId;
    }

    try {
      await API.post(`/comments/${comment.gameId}`, {
        content: `@${comment.user.username} ${replyText}`,
        parentId: parentToSend,
      });

      setReplyText("");
      setShowReply(false);
      refresh();
    } catch (err) {
      console.error("Reply failed", err);
    }
  };

  const handleDelete = async () => {
    try {
      await API.delete(`/comments/${comment.id}`);
      refresh();
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const handleReport = async () => {
    if (!authData?.isLoggedIn) {
      alert("Please login to report.");
      return;
    }

    try {
      await API.post(`/comments/${comment.id}/report`, {
        reason: "Inappropriate",
      });
    } catch (err) {
      console.error("Report failed", err);
    }
  };

  // Support both old and new AuthContext user ID fields.
  const currentUserId = authData?.user?.id ?? authData?.user?._id;

  return (
    <div className={`comment-wrapper depth-${depth}`}>
      <div className="comment-card">
        <div className="comment-header">
          <img
            src={profilepicUrl}
            alt={`${comment.user?.username ?? "User"} profile`}
          />

          <span>@{comment.user?.username}</span>
          <span>{formatDate(comment.createdAt)}</span>
        </div>

        <p>
          {comment.content.split(" ").map((word, index) =>
            word.startsWith("@") ? (
              <a
                key={`${comment.id}-word-${index}`}
                href={`/profile/${word.substring(1)}`}
                className="mention"
              >
                {word}
              </a>
            ) : (
              <span key={`${comment.id}-word-${index}`}> {word}</span>
            )
          )}
        </p>

        <div className="comment-actions">
          <button onClick={handleLike}>
            👍 {comment.likes?.length ?? 0}
          </button>

          <button onClick={() => setShowReply(!showReply)}>
            Reply
          </button>

          {authData?.isLoggedIn &&
            currentUserId === comment.user?.id && (
              <button onClick={handleDelete}>Delete</button>
            )}

          <button onClick={handleReport}>Report</button>
        </div>

        {showReply && (
          <div className="reply-box">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />

            <button onClick={handleReply}>Post Reply</button>
          </div>
        )}
      </div>

      <div className="replies">
        {replies.map((reply) => (
          <CommentCard
            key={reply.id}
            comment={reply}
            allComments={allComments}
            refresh={refresh}
            depth={Math.min(depth + 1, MAX_DEPTH)}
          />
        ))}
      </div>
    </div>
  );
};

export default CommentCard;