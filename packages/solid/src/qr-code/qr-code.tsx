import type { JSX } from "@solidjs/web";
import { A } from "@mobily/ts-belt";
import { type Component, createMemo, omit } from "solid-js";
import { encode } from "uqr";

const QR_ERROR_CORRECTION = "M";
const QR_QUIET_ZONE = 4;

type TQrCodeProps = Omit<JSX.SvgSVGAttributes<SVGSVGElement>, "children"> & {
	value: string;
	size: number;
	title: string;
};

type TQrShape = {
	size: number;
	path: string;
};

const toShape = (value: string): TQrShape => {
	const code = encode(value, {
		ecc: QR_ERROR_CORRECTION,
		border: QR_QUIET_ZONE,
	});
	const rows = A.mapWithIndex(code.data, (y, row) =>
		A.mapWithIndex(row, (x, dark) => (dark ? `M${x} ${y}h1v1h-1z` : "")).join(
			"",
		),
	);

	return { size: code.size, path: rows.join("") };
};

export const QrCode: Component<TQrCodeProps> = (props): JSX.Element => {
	const rest = omit(props, "value", "size", "title");
	const shape = createMemo((): TQrShape => toShape(props.value));

	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			role="img"
			aria-label={props.title}
			width={props.size}
			height={props.size}
			viewBox={`0 0 ${shape().size} ${shape().size}`}
			shape-rendering="crispEdges"
			{...rest}
		>
			<path fill="#ffffff" d={`M0 0h${shape().size}v${shape().size}H0z`} />
			<path fill="#000000" d={shape().path} />
		</svg>
	);
};
