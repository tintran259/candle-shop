import { DownloadOutlined, EditOutlined, FileExcelOutlined, PlusOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Dropdown, Flex, Grid } from "antd";
import { OrderImport } from "@/components/orders/order-import";

type Props = { canExport: boolean; onExport: () => void; onTemplate: () => void; draft: boolean; onCreate: () => void };

// Nút đầu trang Đơn hàng. Máy tính: Xuất Excel · Tải file mẫu · Nhập Excel · Tạo đơn.
// Điện thoại: nút Excel (menu 3 mục) ở đầu trang, Tạo đơn gắn đáy màn hình
export function OrderPageActions({ canExport, onExport, onTemplate, draft, onCreate }: Props) {
  const mobile = Grid.useBreakpoint().sm === false;
  const create = (
    // Điện thoại: gắn cố định đáy màn hình (.mobile-dock, styles/mobile.css)
    <div className="mobile-dock">
      <Button type="primary" icon={draft ? <EditOutlined /> : <PlusOutlined />} onClick={onCreate}>
        {draft ? "Tiếp tục đơn nháp" : "Tạo đơn hàng"}
      </Button>
    </div>
  );

  return (
    <OrderImport
      trigger={(pick) =>
        mobile ? (
          <Flex gap={8} style={{ width: "100%" }}>
            <Dropdown
              trigger={["click"]}
              menu={{
                items: [
                  { key: "export", icon: <DownloadOutlined />, label: "Xuất Excel", disabled: !canExport, onClick: onExport },
                  { key: "template", icon: <FileExcelOutlined />, label: "Tải file mẫu", onClick: onTemplate },
                  { key: "import", icon: <UploadOutlined />, label: "Nhập Excel", onClick: pick },
                ],
              }}
            >
              <Button icon={<FileExcelOutlined />}>Excel</Button>
            </Dropdown>
            {create}
          </Flex>
        ) : (
          <Flex gap={8} wrap>
            <Button icon={<DownloadOutlined />} disabled={!canExport} onClick={onExport}>
              Xuất Excel
            </Button>
            <Button icon={<FileExcelOutlined />} onClick={onTemplate}>
              Tải file mẫu
            </Button>
            <Button icon={<UploadOutlined />} onClick={pick}>
              Nhập Excel
            </Button>
            {create}
          </Flex>
        )
      }
    />
  );
}
