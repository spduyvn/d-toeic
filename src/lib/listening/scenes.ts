/**
 * Ảnh Part 1 là SVG vẽ bằng code (components/listening/scenes.tsx). Đây là danh sách mã ảnh cùng mô tả
 * tiếng Việt: mô tả chỉ hiện sau khi trả lời (và làm nhãn cho trình đọc màn hình lúc đó) để không lộ đáp án.
 */
export const SCENES = {
  "office-typing": "Một phụ nữ ngồi gõ laptop ở bàn làm việc, cạnh chậu cây và cửa sổ.",
  "shelf-boxes": "Các thùng các-tông xếp trên kệ trong nhà kho, không có người.",
  "meeting-chart": "Một người đàn ông đứng chỉ vào biểu đồ trên bảng, hai người ngồi ở bàn họp.",
  "bench-newspaper": "Một người đàn ông ngồi đọc báo trên ghế dài trong công viên, cạnh một cái cây.",
  "bicycles": "Một hàng xe đạp đỗ trước tòa nhà, không có người.",
  "chef-pot": "Một đầu bếp đứng khuấy nồi trên bếp, trên bàn có rau.",
  "ladder-lamp": "Một người thợ đội mũ bảo hộ đứng trên thang thay bóng đèn trần.",
  "checkout-bag": "Nhân viên thu ngân đưa túi hàng qua quầy cho một khách hàng.",
  "suitcase-board": "Một phụ nữ kéo vali đi qua bảng giờ bay ở sân bay.",
  "table-set": "Một bàn ăn đã bày đĩa, ly và dao nĩa, ghế đặt quanh bàn, không có người.",
  "watering-garden": "Một phụ nữ đứng tưới cây bằng bình tưới trong vườn hoa.",
  "phone-desk": "Một người đàn ông nghe điện thoại và nhìn màn hình máy tính, trên bàn có một cái cốc.",
  "shopping-cart": "Một phụ nữ đẩy xe hàng giữa các kệ trong siêu thị.",
  "empty-meeting-room": "Phòng họp trống, ghế xếp quanh bàn dài, trên tường có màn hình.",
  "boats-dock": "Ba chiếc thuyền nhỏ buộc cạnh cầu tàu gỗ, không có người.",
  "painting-wall": "Một người đàn ông dùng con lăn sơn tường, dưới chân có thùng sơn.",
  "stairs-walking": "Một người đàn ông và một phụ nữ đi xuống cầu thang.",
  "photocopier": "Một phụ nữ đứng dùng máy photocopy, cạnh đó có tủ hồ sơ.",
} as const;

export type SceneId = keyof typeof SCENES;
export const SCENE_IDS = Object.keys(SCENES) as [SceneId, ...SceneId[]];
