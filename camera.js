/* 写真は端末内でプレビューし、現在は外部送信しません。 */
window.PhotoInput = (() => {
  let photos = [];
  const inputs = [
    document.getElementById("camera-input"),
    document.getElementById("photo-input")
  ];
  const list = document.getElementById("photo-list");

  function render(target = list, removable = true) {
    if (!target) return;
    target.innerHTML = "";
    photos.forEach((photo, index) => {
      const item = document.createElement("div");
      item.className = "photo-item";
      const img = document.createElement("img");
      img.src = photo.url;
      img.alt = "添付写真 " + (index + 1);
      item.appendChild(img);
      if (removable) {
        const remove = document.createElement("button");
        remove.className = "photo-remove";
        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "写真を削除");
        remove.addEventListener("click", () => {
          URL.revokeObjectURL(photos[index].url);
          photos.splice(index, 1);
          render();
        });
        item.appendChild(remove);
      }
      target.appendChild(item);
    });
  }

  inputs.forEach(input => {
    input.addEventListener("change", () => {
      for (const file of input.files || []) {
        if (file.type.startsWith("image/")) {
          photos.push({ file, url: URL.createObjectURL(file) });
        }
      }
      input.value = "";
      render();
    });
  });

  function getFiles() { return photos.map(photo => photo.file); }
  function renderReview(target) { render(target, false); }
  function clear() {
    photos.forEach(photo => URL.revokeObjectURL(photo.url));
    photos = [];
    render();
  }
  return { getFiles, renderReview, clear };
})();
