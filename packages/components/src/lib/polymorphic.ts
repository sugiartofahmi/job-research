import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import type { JSX, ValidComponent } from "@solidjs/web";

export type TClass = JSX.HTMLAttributes<HTMLElement>["class"];

export type TStyledProps = {
	class?: TClass;
	children?: JSX.Element;
};

export type TPolymorphicProps<
	TElement extends ValidComponent,
	TOwnProps extends object = TStyledProps,
> = PolymorphicProps<TElement, TOwnProps & TStyledProps>;
