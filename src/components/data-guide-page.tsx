import Link from "next/link";
import type { ReactNode } from "react";
import type { IconName } from "@/lib/icons";
import { Icon } from "./icon";
import { PageLayout } from "./page-layout";

function Part({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2 className="flex items-center gap-2.5 text-lg font-semibold">
        <Icon name={icon} className="size-6 shrink-0 text-brand-600 dark:text-brand-100" /> {title}
      </h2>
      <div className="mt-3 max-w-prose space-y-3 text-soft [&_strong]:text-ink">{children}</div>
    </section>
  );
}

const Steps = ({ children }: { children: ReactNode }) => <ol className="list-decimal space-y-2 pl-5">{children}</ol>;
const Points = ({ children }: { children: ReactNode }) => <ul className="list-disc space-y-2 pl-5">{children}</ul>;

/** /cai-dat/du-lieu/ : giải thích cho người học dữ liệu của họ nằm ở đâu, nhiều người dùng chung thế nào, giữ và chuyển máy ra sao. */
export function DataGuidePage() {
  return (
    <PageLayout title="Dữ liệu học được lưu thế nào" intro="App không có tài khoản. Tiến độ của bạn nằm ngay trong trình duyệt bạn đang học, không gửi lên máy chủ nào.">
      <Part icon="users" title="Mỗi trình duyệt là một người học">
        <p>App nhớ theo <strong>trình duyệt trên từng máy</strong>, không theo tên người. Vì vậy:</p>
        <Points>
          <li>Hai người học trên hai điện thoại thì tiến độ riêng hoàn toàn, không ai thấy của ai.</li>
          <li>Một người học trên cả điện thoại và máy tính thì có hai tiến độ khác nhau, app không tự gộp.</li>
          <li>Hai người dùng chung một trình duyệt thì tiến độ bị trộn làm một.</li>
        </Points>
      </Part>

      <Part icon="note" title="App lưu những gì, lúc nào">
        <p>App lưu ngay sau mỗi câu trả lời, không cần bấm nút và không cần mạng. Tắt máy giữa chừng thì chỉ mất câu đang làm dở.</p>
        <Points>
          <li>Lịch ôn của từng từ, từ riêng bạn đã nhập.</li>
          <li>Mọi câu đã trả lời, sổ lỗi sai, chuỗi ngày học.</li>
          <li>Kết quả xếp lớp, thi thử, kiểm tra cuối chặng.</li>
          <li>Cài đặt, ngày thi, hạng và kỷ lục trong trò chơi.</li>
        </Points>
      </Part>

      <Part icon="office" title="Nhiều người học chung một máy tính">
        <p>Tạo cho mỗi người một hồ sơ trong Chrome hoặc Edge. Mỗi hồ sơ có tiến độ riêng.</p>
        <Steps>
          <li>Bấm ảnh đại diện ở góc trên bên phải trình duyệt.</li>
          <li>Chọn thêm hồ sơ mới và đặt tên người học.</li>
          <li>Mở d-toeic trong cửa sổ của hồ sơ đó, từ lần sau luôn học ở đúng hồ sơ.</li>
        </Steps>
        <p>Trên điện thoại dùng chung, cách đơn giản là mỗi người dùng một trình duyệt khác nhau. Không học trong cửa sổ ẩn danh: đóng cửa sổ là mất hết.</p>
      </Part>

      <Part icon="repeat" title="Chuyển sang máy khác">
        <Steps>
          <li>Ở máy cũ, vào <Link href="/cai-dat/#du-lieu" className="underline">Cài đặt, mục Dữ liệu học</Link>, bấm <strong>Sao lưu ngay</strong>.</li>
          <li>Gửi tệp sang máy mới, ví dụ qua Google Drive.</li>
          <li>Ở máy mới, mở cùng mục đó, bấm <strong>Nhập bản sao lưu</strong> và chọn tệp.</li>
        </Steps>
        <p><strong>Nhập là thay thế, không phải gộp:</strong> tiến độ đang có trên máy mới sẽ bị thay bằng tệp. Nếu học trên hai máy, hãy chọn một máy làm chính. Gói âm thanh không nằm trong tệp, cần tải lại ở máy mới.</p>
      </Part>

      <Part icon="warning" title="Khi nào có thể mất dữ liệu">
        <Points>
          <li>Xóa dữ liệu trang web hoặc “dữ liệu duyệt web” trong trình duyệt.</li>
          <li>Gỡ app đã cài, hoặc xóa hồ sơ trình duyệt.</li>
          <li>Máy gần đầy, trình duyệt tự dọn khi chưa bật lưu lâu dài.</li>
          <li>iPhone: học trong Safari mà nhiều ngày không mở lại, Safari có thể tự xóa. Nên thêm app vào MH chính. App đã thêm có dữ liệu tách với Safari, nên hãy sao lưu trước rồi nhập lại trong app.</li>
        </Points>
      </Part>

      <Part icon="shield" title="Giữ dữ liệu cho chắc">
        <Points>
          <li><strong>Máy tính dùng Chrome hoặc Edge:</strong> bấm “Chọn thư mục tự sao lưu” một lần. Có bài mới là app ghi thêm bản sao khi bạn mở app. Nhiều người học chung máy thì mỗi người chọn một thư mục riêng, kẻo ghi đè lên nhau.</li>
          <li><strong>Điện thoại:</strong> app nhắc khi đã lâu chưa sao lưu. Bấm “Sao lưu ngay” và cất tệp lên Google Drive hoặc iCloud.</li>
          <li>Tệp sao lưu chứa toàn bộ quá trình học và không có mật khẩu, chỉ gửi cho người bạn tin.</li>
        </Points>
        <Link href="/cai-dat/#du-lieu" className="btn-primary">Mở phần sao lưu</Link>
      </Part>
    </PageLayout>
  );
}
