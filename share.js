function initShareButtons() {
  // Twitterでシェア
  const twitterBtn = document.querySelector("#twitter-share-btn");
  if (twitterBtn) {
    twitterBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const pageUrl = location.href;
      const heading = document.querySelector(".news h2");
      const articleTitle = heading?.textContent.trim() || "sushihamster";
      const shareTitle = articleTitle + " | sushihamster";
      const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(pageUrl)}`;
      window.open(twitterUrl, "_blank", "noopener,noreferrer,width=550,height=420");
    });
  }

  // Instagram
  const instaBtn = document.querySelector(".sns-btn.ig");
  if (instaBtn) {
    instaBtn.addEventListener("click", (e) => {
      e.preventDefault();
      alert("InstagramストーリーズはWebから直接共有できません。\nスマホで画面をスクショしてInstagramにアップしてください📸");
    });
  }

  // YouTube
  const ytBtn = document.querySelector(".sns-btn.yt");
  if (ytBtn) {
    ytBtn.addEventListener("click", (e) => {
      e.preventDefault();
      alert("YouTubeの動画リンクをここに設定してください！");
    });
  }
}
