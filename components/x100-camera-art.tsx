/**
 * X100 桌宠的像素机身。
 *
 * 纯静态 SVG，不含任何状态：所有动态都靠父级挂在上面的 CSS 变量
 * （--x100-tint 色温、--x100-accent 霓虹青、--pupil-x/y 瞳孔偏移、
 * --lean 倾斜）和 data-* 属性驱动。唯一从外部传进来的是 flash，
 * 它每按一次快门加一，用来重放闪白动画。
 *
 * 单独成文件的原因：这是一百多行绘图代码，和拖拽、行走、卖萌、
 * 眼神跟随没有一行关系。混在一起时，调一个镜头像素块的坐标要
 * 在七百行里翻。
 *
 * 机身用零件拼而不是一张整图，因为零件要独立动：
 * 瞳孔跟着光标、镜头环整点转、机身朝你偏一两度。
 */

interface X100CameraArtProps {
  /** 快门计数。每加一就重放一次闪白。 */
  flash: number
}

export default function X100CameraArt({ flash }: X100CameraArtProps) {
  return (
    <svg viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g className="x100-pet__camera">
        {/* ── 像素块机身（无渐变、无圆角，硬直角纯色块） ── */}

        {/* 机身主体：黑皮革下半部，像素化的银顶盖 */}
        <rect
          x="4"
          y="26"
          width="64"
          height="34"
          fill="#141419"
          stroke="var(--x100-accent)"
          strokeWidth="2"
        />
        {/* 皮革上的像素纹理块 */}
        <rect x="4" y="26" width="64" height="6" fill="#1c1c22" />
        <rect x="8" y="34" width="14" height="20" fill="#101014" />

        {/* 像素拨盘：方块堆叠，画在顶盖前 */}
        <rect x="10" y="12" width="8" height="8" fill="#c6cad1" stroke="#6f757d" strokeWidth="1.5" />
        <rect x="11.5" y="10.5" width="5" height="3" fill="#dde0e5" />
        <rect x="28" y="13" width="7" height="7" fill="#aeb3ba" stroke="#6f757d" strokeWidth="1.5" />

        {/* 像素银顶盖 */}
        <rect x="4" y="18" width="64" height="10" fill="#c9cdd4" stroke="#7b8189" strokeWidth="1.5" />
        <rect x="4" y="18" width="64" height="3" fill="#e4e7eb" />

        {/* 像素热靴 */}
        <rect x="40" y="13" width="14" height="5" fill="#7c8289" />
        <rect x="43" y="15" width="8" height="3" fill="#33373d" />

        {/* 像素手柄纹理 */}
        <rect x="6" y="34" width="2" height="18" fill="#2a2a33" />
        <rect x="10" y="34" width="2" height="18" fill="#2a2a33" />
        <rect x="14" y="34" width="2" height="18" fill="#2a2a33" />

        {/* 色温指示灯 */}
        <rect x="64" y="22" width="3" height="3" fill="var(--x100-tint)" />

        {/* ── 像素镜头：方块点阵 ── */}
        <g transform="translate(0 -1)">
          {/* 外镜筒 */}
          <rect x="12" y="30" width="32" height="31" fill="#15151a" stroke="#8b9199" strokeWidth="2" />
          {/* 像素镜头环：一圈小方块 */}
          <rect x="17" y="33" width="5" height="5" fill="#41454d" />
          <rect x="25" y="33" width="5" height="5" fill="#41454d" />
          <rect x="33" y="33" width="5" height="5" fill="#41454d" />
          <rect x="17" y="41" width="5" height="5" fill="#41454d" />
          <rect x="33" y="41" width="5" height="5" fill="#41454d" />
          <rect x="17" y="49" width="5" height="5" fill="#41454d" />
          <rect x="25" y="49" width="5" height="5" fill="#41454d" />
          <rect x="33" y="49" width="5" height="5" fill="#41454d" />
          {/* 镜片玻璃：方块 */}
          <rect x="21" y="38" width="14" height="14" fill="#141b26" stroke="#43536a" strokeWidth="1" />
          <rect x="24" y="41" width="6" height="6" fill="#2a3a50" />
          <rect x="27" y="44" width="4" height="4" fill="#43536a" />
        </g>

        {/* ── 取景器：像素眼睛 + 表情（加大，作为「脸」） ── */}
        <rect x="46" y="26" width="22" height="15" fill="#0a0a0f" stroke="#4d525a" strokeWidth="2" />
        <rect
          className="x100-pet__window-glow"
          x="46"
          y="26"
          width="22"
          height="15"
          fill="var(--x100-tint)"
          fillOpacity="0.12"
        />
        {/* 像素瞳孔（眼睛），加大到 8x8 */}
        <g className="x100-pet__eye">
          <rect className="x100-pet__pupil" x="52" y="29" width="8" height="8" fill="var(--x100-accent)" />
          <rect className="x100-pet__pupil" x="54" y="30" width="3" height="3" fill="#fff" fillOpacity="0.8" />
        </g>
        {/* 表情：眉毛 + 嘴巴（默认开心表情） */}
        <g className="x100-pet__face">
          {/* 眉毛 */}
          <rect className="x100-pet__brow" x="50" y="27" width="5" height="2" fill="var(--x100-accent)" />
          <rect className="x100-pet__brow" x="59" y="27" width="5" height="2" fill="var(--x100-accent)" />
          {/* 嘴巴（微笑的像素弧，位于眼睛下方） */}
          <rect className="x100-pet__mouth" x="54" y="38.5" width="3" height="2" fill="var(--x100-accent)" />
          <rect className="x100-pet__mouth" x="57" y="38.5" width="3" height="2" fill="var(--x100-accent)" />
        </g>

        {/* ── 像素小脚 ── */}
        <g className="x100-pet__feet">
          <rect className="x100-pet__foot x100-pet__foot--l" x="18" y="59" width="8" height="5" fill="#1c1c22" stroke="var(--x100-accent)" strokeWidth="1.5" />
          <rect className="x100-pet__foot x100-pet__foot--r" x="38" y="59" width="8" height="5" fill="#1c1c22" stroke="var(--x100-accent)" strokeWidth="1.5" />
        </g>

        {flash > 0 && (
          <rect
            key={flash}
            className="x100-pet__flash"
            x="4"
            y="18"
            width="64"
            height="42"
            fill="#fff"
          />
        )}
      </g>
    </svg>
  )
}
