import { PiCaretDown, PiCaretUp } from "react-icons/pi";

export default function CommentSection({ showComments, onToggle }) {
  // Sample comments data
  const comments = {
    "others": [
      {
        id: 1,
        author: "Adjei K.",
        avatar: "AK",
        message: "Okay Sir.",
        time: "2 hours ago"
      },
      {
        id: 2,
        author: "Micheal Yeboah",
        avatar: "MY",
        message: "KK.",
        time: "1 hour ago"
      },
      {
        id: 3,
        author: "Kwabena Boateng",
        avatar: "KB",
        message: "Thanks, Mr. Principal.",
        time: "45 minutes ago"
      },
      {
        id: 4,
        author: "Emelia",
        avatar: "EM",
        message: "God bless you Sir.",
        time: "30 minutes ago"
      }
    ],
    "my": [
      {
        id: 5,
        author: "Boateng",
        avatar: "BO",
        message: "That's good of you, Sir. Looking forward to the quizzes.",
        time: "15 minutes ago"
      }
    ]
  };

  const totalComments = comments.others.length + comments.my.length;

  return (
    <div className="comments-section">
      <div className="comments-header">
        <h3 className="comments-title">Comments ({totalComments})</h3>
        <button 
          className="comments-toggle" 
          onClick={onToggle}
          aria-expanded={showComments}
        >
          {showComments ? (
            <>
              <PiCaretUp /> Hide Comments
            </>
          ) : (
            <>
              <PiCaretDown /> Show Comments
            </>
          )}
        </button>
      </div>
      
      {showComments && (
        <>
          <div className="comments-list">
            {/* Other People's Comments */}
            {comments.others.map(comment => (
              <div key={comment.id} className="comment">
                <div className="comment-avatar">{comment.avatar}</div>
                <div className="comment-content">
                  <div className="comment-header">
                    <span className="comment-author">{comment.author}</span>
                    <span className="comment-time">{comment.time}</span>
                  </div>
                  <p className="comment-text">{comment.message}</p>
                </div>
              </div>
            ))}

            {/* My Comments */}
            {comments.my.map(comment => (
              <div key={comment.id} className="comment my-comment">
                <div className="comment-content">
                  <div className="comment-header">
                    <span className="comment-author">{comment.author}</span>
                    <span className="comment-time">{comment.time}</span>
                  </div>
                  <p className="comment-text">{comment.message}</p>
                </div>
                <div className="comment-avatar">{comment.avatar}</div>
              </div>
            ))}
          </div>

          <button className="load-more comments">
            ...load more comments
          </button>
        </>
      )}
    </div>
  );
}
