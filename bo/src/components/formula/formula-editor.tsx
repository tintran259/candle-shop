import { Flex } from "antd";
import { memo, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { ExtrasRow, JarRow, ScentRow, WaxRow, type FormulaUpdate } from "@/components/formula/formula-rows";
import { isJar, type Formula } from "@/lib/formula";
import { toMap } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";

type Props = { value: Formula; onChange: (f: Formula) => void; materials: Material[] };

// Công thức 1 cây: hũ, sáp (gram theo hũ, chia % từng loại), tinh dầu (tỉ lệ theo sáp, chia % từng mùi), nguyên liệu khác (bấc, nắp, màu, trang trí, bao bì…).
// Gõ ở phần nào thì chỉ phần đó vẽ lại: mỗi phần nhớ riêng, hàm sửa cố định đọc bản công thức mới nhất.
// Bỏ qua onChange khi so props (Form truyền hàm mới mỗi lần, kể cả lúc chỉ đổi trạng thái kiểm tra hợp lệ) — luôn gọi bản mới nhất qua ref
export const FormulaEditor = memo(
  function FormulaEditor({ value: f, onChange, materials }: Props) {
    const latest = useRef({ f, onChange });
    useLayoutEffect(() => {
      latest.current = { f, onChange };
    });
    const update = useCallback<FormulaUpdate>((fn) => {
      const next = { ...latest.current.f, ...fn(latest.current.f) };
      // Hai lần sửa liền nhau trước khi vẽ lại vẫn cộng dồn đúng
      latest.current.f = next;
      latest.current.onChange(next);
    }, []);

    const lists = useMemo(
      () => ({
        map: toMap(materials),
        jars: materials.filter(isJar),
        waxes: materials.filter((m) => m.category === "wax"),
        scents: materials.filter((m) => m.category === "fragrance"),
      }),
      [materials],
    );
    const { map } = lists;
    // Mỗi dòng nguyên liệu khác: bỏ hũ đang chọn và nguyên liệu đã có ở dòng khác
    const extraIds = f.extras.map((e) => e.materialId).join("|");
    const extraLists = useMemo(() => {
      const ids = extraIds.split("|");
      const others = materials.filter((m) => m.id !== f.jarId && m.category !== "wax" && m.category !== "fragrance");
      return ids.map((id) => others.filter((m) => m.id === id || !ids.includes(m.id)));
    }, [materials, f.jarId, extraIds]);

    return (
      <Flex vertical gap={16} role="group" aria-label="Công thức 1 cây">
        <JarRow jars={lists.jars} jar={f.jarId ? map.get(f.jarId) : undefined} map={map} update={update} />
        <WaxRow list={lists.waxes} parts={f.waxes} wax={f.wax} map={map} update={update} />
        <ScentRow list={lists.scents} parts={f.scents} wax={f.wax} load={f.load} map={map} update={update} />
        <ExtrasRow extras={f.extras} lists={extraLists} map={map} update={update} />
      </Flex>
    );
  },
  (a, b) => a.value === b.value && a.materials === b.materials,
);
