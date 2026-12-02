import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { App, Button, Divider, Flex, Input, Select, Typography } from "antd";
import { Tooltip } from "@/components/tooltip";
import { usePosts } from "@/hooks/use-posts";
import { useState } from "react";
import { topicError, usePostTopics } from "@/hooks/use-post-topics";
import { isDefaultTopic, TOPIC_NAME_MAX } from "@/lib/posts/types";

// Ô chọn chủ đề bài Cẩm nang; cuối danh sách thả xuống có ô "Thêm chủ đề" — gõ tên, Enter / bấm Thêm thì tạo và chọn luôn cho bài này.
// Tên trùng (kể cả khác hoa / thường / dấu) báo ngay dưới ô. Chủ đề đã thêm có nút xóa (hỏi lại); đang có bài dùng (kể cả bài đang viết) thì nút mờ,
// rê vào thấy số bài — chuyển bài sang chủ đề khác trước. 3 chủ đề có sẵn không xóa được
export function TopicSelect({ value, onChange, postId }: { value: string; onChange: (id: string) => void; postId?: string }) {
  const { modal } = App.useApp();
  const { topics, add, remove } = usePostTopics();
  const { posts } = usePosts();
  // Số bài dùng từng chủ đề: bài đã lưu (trừ bài đang viết) + lựa chọn hiện tại của bài đang viết
  const usage = (id: string) => posts.filter((p) => p.id !== postId && p.topic === id).length + (value === id ? 1 : 0);
  const ask = (id: string, name: string) =>
    modal.confirm({
      title: `Xóa chủ đề “${name}”?`,
      content: "Chủ đề không còn bài nào. Xóa rồi không khôi phục được.",
      okText: "Xóa",
      okButtonProps: { danger: true },
      cancelText: "Hủy",
      onOk: () => remove(id),
    });
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);
  const error = name.trim() ? topicError(name, topics) : null;

  const create = () => {
    if (topicError(name, topics)) return;
    onChange(add(name));
    setName("");
    setOpen(false);
  };

  return (
    <Select
      value={value}
      onChange={onChange}
      open={open}
      onOpenChange={setOpen}
      aria-label="Chủ đề"
      options={[...topics.map((t) => ({ value: t.id, label: t.name })), ...(topics.some((t) => t.id === value) ? [] : [{ value, label: value }])]}
      optionRender={(o) => {
        const id = String(o.value);
        if (isDefaultTopic(id)) return o.label;
        const used = usage(id);
        return (
          <Flex justify="space-between" align="center" gap={8}>
            <span>{o.label}</span>
            <Tooltip title={used ? `Đang có ${used} bài — chuyển sang chủ đề khác trước khi xóa` : "Xóa chủ đề"}>
              <Button
                type="text"
                size="small"
                danger={!used}
                disabled={!!used}
                icon={<DeleteOutlined />}
                aria-label={`Xóa chủ đề ${o.label}`}
                // Không để bấm nút chọn luôn chủ đề / đóng danh sách
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  ask(id, String(o.label));
                }}
              />
            </Tooltip>
          </Flex>
        );
      }}
      popupRender={(menu) => (
        <>
          {menu}
          <Divider style={{ margin: "6px 0" }} />
          <Flex vertical gap={4} style={{ padding: "0 8px 6px" }}>
            <Flex gap={8}>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  // Không để ô chọn bắt phím (Enter chọn mục, chữ cái nhảy mục)
                  e.stopPropagation();
                  if (e.key === "Enter") create();
                }}
                placeholder="Thêm chủ đề mới"
                maxLength={TOPIC_NAME_MAX}
                status={error ? "error" : undefined}
                aria-label="Tên chủ đề mới"
              />
              <Button type="text" icon={<PlusOutlined />} onClick={create} disabled={!name.trim() || !!error}>
                Thêm
              </Button>
            </Flex>
            {error && (
              <Typography.Text type="danger" style={{ fontSize: 12 }}>
                {error}
              </Typography.Text>
            )}
          </Flex>
        </>
      )}
    />
  );
}
