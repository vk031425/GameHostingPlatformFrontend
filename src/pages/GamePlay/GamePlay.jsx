import { useParams } from "react-router-dom";
import { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import "./GamePlay.css";
import PurchaseGameCard from "../../components/PurchaseGameCard/PurchaseGameCard";
import PlayGameCard from "../../components/PlayGameCard/PlayGameCard";
import DownloadGameCard from "../../components/DownloadGameCard/DownloadGameCard";
import RatingCard from "../../components/RatingCard/RatingCard";
import CommentCard from "../../components/CommentCard/CommentCard";
import API from "../../config/api";
import { CDN_BASE_URL } from "../../utils/constants";
import { formatDate } from "../../utils/formatDate";

const GamePlay = () => {
  const { slug } = useParams();
  const { authData, setAuthData } = useContext(AuthContext);

  const [gamedata, setgameData] = useState(null);
  const [mediaMode, setMediaMode] = useState("trailer");
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");

  const getYoutubeEmbedUrl = (url) => {
    if (!url) return null;

    try {
      const parsed = new URL(url);

      if (parsed.hostname.includes("youtu.be")) {
        return `https://www.youtube.com/embed${parsed.pathname}`;
      }

      if (parsed.searchParams.get("v")) {
        return `https://www.youtube.com/embed/${parsed.searchParams.get("v")}`;
      }

      return null;
    } catch {
      return null;
    }
  };

  const trailerEmbedUrl = getYoutubeEmbedUrl(gamedata?.trailerUrl);
  const videoId = trailerEmbedUrl ? trailerEmbedUrl.split("/embed/")[1] : null;

  const thumbnailUrl = gamedata?.thumbnailUrl
    ? `${CDN_BASE_URL}/${gamedata.thumbnailUrl}`
    : "/images/fallback-thumbnail.jpg";

  const gameUrl = gamedata?.webEntry
    ? `${CDN_BASE_URL}/${gamedata.webEntry}`
    : "/images/fallback-thumbnail.jpg";

  const gameId = gamedata?._id || gamedata?.id;

  const purchased =
    authData?.isLoggedIn &&
    gamedata &&
    authData.user?.purchasedGames?.includes(gameId);

  const getgameData = async () => {
    try {
      const response = await API.get(`/games/${slug}`);
      setgameData(response.data);
    } catch (err) {
      console.error("Error fetching game:", err);
    }
  };

  const getTopRightCard = () => {
    if (!gamedata) return null;

    if (gamedata.isPremium && !purchased) {
      return (
        <PurchaseGameCard
          price={gamedata.price}
          setAuthData={setAuthData}
          authData={authData}
          gameId={gameId}
        />
      );
    }

    if (gamedata.distributionType === "browser") {
      return (
        <PlayGameCard
          mediaMode={mediaMode}
          setMediaMode={setMediaMode}
          authData={authData}
          gameId={gameId}
          setAuthData={setAuthData}
        />
      );
    }

    return (
      <DownloadGameCard
        gameId={gameId}
        authData={authData}
        setAuthData={setAuthData}
        build={gamedata.buildFileKey}
      />
    );
  };

  const fetchComments = async () => {
    if (!gameId) return;

    try {
      const res = await API.get(`/comments/${gameId}`);
      setComments(res.data);
    } catch (err) {
      console.error("Error fetching comments:", err);
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim()) return;

    try {
      const res = await API.post(`/comments/${gameId}`, {
        content: newComment,
      });

      setComments((prevComments) => [res.data, ...prevComments]);
      setNewComment("");
    } catch (err) {
      console.error("Error posting comment:", err);
    }
  };

  useEffect(() => {
    if (!gamedata) return;

    if (trailerEmbedUrl) {
      setMediaMode("trailer");
    } else if (gamedata.distributionType === "browser") {
      setMediaMode("game");
    }
  }, [gamedata, trailerEmbedUrl]);

  useEffect(() => {
    if (slug) {
      getgameData();
    }
  }, [slug]);

  useEffect(() => {
    if (gameId) {
      API.post(`/games/${gameId}/view`).catch((err) => {
        console.error("Error recording game view:", err);
      });

      fetchComments();
    }
  }, [gameId]);

  if (!gamedata) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <div className="gameplay-page-container">
        <h1 id="game-title">{gamedata.title}</h1>

        <section className="gameplay-top-section">
          <div className="gameplay-top-left">
            <div className="gameplay-playscreen">
              {/* TRAILER */}
              {mediaMode === "trailer" && trailerEmbedUrl && (
                <iframe
                  key="trailer"
                  src={`${trailerEmbedUrl}?autoplay=1&mute=1&rel=0&modestbranding=1&controls=1&showinfo=0&loop=1&playlist=${videoId}`}
                  title="Game Trailer"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )}

              {/* GAME */}
              {mediaMode === "game" &&
                gamedata.distributionType === "browser" &&
                (!gamedata.isPremium || purchased) && (
                  <iframe
                    key="game"
                    src={gameUrl}
                    title={gamedata.title}
                    frameBorder="0"
                    allowFullScreen
                  />
                )}

              {/* FALLBACK THUMBNAIL */}
              {!trailerEmbedUrl && mediaMode === "trailer" && (
                <div className="thumbnail-container">
                  <img src={thumbnailUrl} alt={gamedata.title} />
                </div>
              )}
            </div>

            {/* Screenshots Section */}
            {gamedata.screenshots?.length > 0 && (
              <div className="gameplay-screenshots">
                {gamedata.screenshots.map((shot, index) => {
                  const screenshotUrl =
                    typeof shot === "string"
                      ? shot
                      : shot.imageUrl || shot.screenshotUrl || shot.url;

                  if (!screenshotUrl) return null;

                  return (
                    <div
                      className="screenshot-card"
                      key={shot.id || screenshotUrl || index}
                    >
                      <img
                        src={`${CDN_BASE_URL}/${screenshotUrl}`}
                        alt={`Screenshot ${index + 1}`}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            <h1>About this game</h1>

            {/* Categories */}
            <div className="gameplay-game-tags">
              {gamedata.categories?.map((category) => (
                <button key={category.id} className="gameplay-tag-button">
                  {typeof category === "string" ? category : category.category}
                </button>
              ))}
            </div>

            <p>{gamedata.shortDescription}</p>
            <p>{gamedata.description}</p>
          </div>

          <div className="gameplay-top-right">
            <div className="gameplay-gamedetails-card">
              <h1>Game Details</h1>
              <hr />

              <div className="gameplay-gamedetails">
                <div className="detail">
                  <p>Release Date</p>
                  <p>{formatDate(gamedata.createdAt)}</p>
                </div>

                <div className="detail">
                  <p>Developer</p>
                  <p>{gamedata.developer?.fullName}</p>
                </div>

                <div className="detail">
                  <p>Version</p>
                  <p>{gamedata.version}</p>
                </div>

                <div className="detail">
                  <p>Subscription</p>
                  <p>{gamedata.isPremium ? "Premium" : "Free"}</p>
                </div>
              </div>
            </div>

            {getTopRightCard()}

            <RatingCard
              rating={gamedata.rating}
              totalRatings={
                gamedata.totalRatings ?? gamedata.userRatings?.length ?? 0
              }
              userRatings={gamedata.userRatings || []}
              gameId={gameId}
              setgameData={setgameData}
              userRating={gamedata.userRating}
            />
          </div>
        </section>

        <section className="comment-section">
          <h1>Comments ({comments.length})</h1>

          {authData?.isLoggedIn ? (
            <div className="comment-input-box">
              <textarea
                placeholder="Write your comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
              />

              <button onClick={handlePostComment}>Post</button>
            </div>
          ) : (
            <p>Please login to comment.</p>
          )}

          <div className="comment-list">
            {comments
              .filter((comment) => !comment.parent)
              .map((comment) => (
                <CommentCard
                  key={comment._id || comment.id}
                  comment={comment}
                  allComments={comments}
                  refresh={fetchComments}
                  depth={1}
                />
              ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default GamePlay;
