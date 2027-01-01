
import "./RatingCard.css";
import { useEffect, useMemo, useState, useContext } from "react";
import API from "../../config/api";
import { AuthContext } from "../../context/AuthContext";

const RatingRow = ({ stars, count, maxCount }) => {
  const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;

  return (
    <div className="rating-row">
      <div className="stars-container">
        {[...Array(5)].map((_, i) => (
          <i
            key={i}
            className={`fa-solid fa-star ${
              i < stars ? "yellow-star" : "normal-star"
            }`}
          />
        ))}
      </div>

      <div className="bar-container">
        <div
          className="bar-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="rating-count">{count}</div>
    </div>
  );
};

const RatingCard = ({
  rating,
  totalRatings,
  userRatings = [],
  gameId,
  setgameData,
  userRating,
}) => {
  const [hoveredStar, setHoveredStar] = useState(0);
  const [selectedStar, setSelectedStar] = useState(userRating || 0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { authData } = useContext(AuthContext);

  // Calculate distribution from the userRatings array.
  const ratingDistribution = useMemo(() => {
    const distribution = [0, 0, 0, 0, 0];

    userRatings.forEach((item) => {
      const star = Number(item.rating);

      if (Number.isInteger(star) && star >= 1 && star <= 5) {
        distribution[star - 1]++;
      }
    });

    return distribution;
  }, [userRatings]);

  const maxCount = Math.max(...ratingDistribution, 0);

  const handleRate = async (star) => {
    if (!authData?.isLoggedIn) {
      alert("Please login to rate this game.");
      return;
    }

    if (isSubmitting) return;

    try {
      setIsSubmitting(true);

      const res = await API.post(`/games/${gameId}/rate`, {
        rating: star,
      });

      setSelectedStar(star);

      setgameData((prev) => ({
        ...prev,
        rating: res.data.rating,
        totalRatings: res.data.totalRatings,
        userRating: star,
      }));
    } catch (err) {
      console.error("Rating error:", err);
      alert(
        err.response?.data?.message ||
        "Unable to submit your rating. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    setSelectedStar(userRating || 0);
  }, [userRating]);

  return (
    <div className="rating-card">
      {/* TOP */}
      <div className="rating-card-top">
        <h1>Rating</h1>
        <p>
          Rating: {Number(rating || 0).toFixed(1)}
        </p>
      </div>

      <hr />

      {/* MIDDLE - RATING DISTRIBUTION */}
      <div className="rating-card-middle">
        {[5, 4, 3, 2, 1].map((starValue) => {
          const count = ratingDistribution[starValue - 1];

          return (
            <RatingRow
              key={starValue}
              stars={starValue}
              count={count}
              maxCount={maxCount}
            />
          );
        })}
      </div>

      <hr />

      {/* BOTTOM - USER RATING */}
      <div className="rating-card-bottom">
        <h2>Rate this game :</h2>

        <div className="rating-card-bottom-stars">
          {[...Array(5)].map((_, i) => {
            const starValue = i + 1;

            return (
              <i
                key={starValue}
                className={`fa-solid fa-star ${
                  starValue <= (hoveredStar || selectedStar)
                    ? "yellow-star"
                    : "normal-star"
                }`}
                onMouseEnter={() => setHoveredStar(starValue)}
                onMouseLeave={() => setHoveredStar(0)}
                onClick={() => handleRate(starValue)}
                style={{
                  cursor: isSubmitting ? "not-allowed" : "pointer",
                  pointerEvents: isSubmitting ? "none" : "auto",
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default RatingCard;
