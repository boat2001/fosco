const SharetherCard = ({ onVisit }) => {
  const handleVisit = () => {
    if (onVisit) {
      onVisit();
    } else {
      window.open('https://sharether.com', '_blank');
    }
  };

  return (
    <div className="card green dashboard-card dashboard-sharether">
      <div className="card-head btn-success">
        <p className="card-head-text">
          Sharether <span className="card-icon"><img src="/sharether-logo.webp" alt="Sharether Logo" /></span>
        </p>
        <span className="status">01</span>
      </div>
      <div className="card-contents">
        <div className="sharether ucc">
          <span className="sharether-text">
            Sharether helps you get resources and learn. Read educative articles and get past questions for all your courses.
          </span>
          <div className="sharether-actions">
            <button className="sharether-btn" onClick={handleVisit}>Visit Site Now</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SharetherCard;
