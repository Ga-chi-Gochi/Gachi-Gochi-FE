import { Image } from 'expo-image';
import { Platform, TextInput, View, type TextInputProps } from 'react-native';

import { gachiUi } from '@/constants/gachi-ui';
import { uiWire } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';

const pixelImageStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

type GachiTextFieldProps = Pick<
  TextInputProps,
  | 'value'
  | 'onChangeText'
  | 'onFocus'
  | 'onBlur'
  | 'placeholder'
  | 'editable'
  | 'secureTextEntry'
  | 'keyboardType'
  | 'autoCapitalize'
  | 'accessibilityLabel'
>
& {
  /** 와이어프레임 도트 입력칸 그림(280×36)을 테두리로 쓴다 */
  framed?: boolean;
};

/** 로그인과 같은 크림톤 입력창. Galmuri9 + gachiUi 테두리 */
export function GachiTextField({
  value,
  onChangeText,
  onFocus,
  onBlur,
  placeholder,
  editable = true,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  accessibilityLabel,
  framed = false,
}: GachiTextFieldProps) {
  const { scale } = useResponsive();
  const u = useWireUnit();
  if (framed) {
    return (
      <View style={{ width: 280 * u, height: 36 * u, alignSelf: 'center' }}>
        <Image
          source={uiWire.inputField}
          style={{ position: 'absolute', width: '100%', height: '100%', ...pixelImageStyle }}
          contentFit="fill"
        />
        <TextInput
          accessibilityLabel={accessibilityLabel ?? placeholder}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          placeholderTextColor={gachiUi.inkSoft}
          editable={editable}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          style={{
            flex: 1,
            // 웹에서 absolute 그림이 입력칸을 덮지 않게 위로 올린다
            position: 'relative',
            zIndex: 1,
            paddingHorizontal: scale(14),
            color: gachiUi.ink,
            fontFamily: 'Galmuri9',
            fontSize: scale(12),
          }}
        />
      </View>
    );
  }
  return (
    <TextInput
      accessibilityLabel={accessibilityLabel ?? placeholder}
      value={value}
      onChangeText={onChangeText}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder={placeholder}
      placeholderTextColor={gachiUi.inkSoft}
      editable={editable}
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      style={{
        alignSelf: 'stretch',
        minHeight: scale(48),
        backgroundColor: gachiUi.white,
        borderWidth: scale(gachiUi.border),
        borderColor: gachiUi.ink,
        borderRadius: scale(8),
        paddingHorizontal: scale(14),
        color: gachiUi.ink,
        fontFamily: 'Galmuri9',
        fontSize: scale(10),
      }}
    />
  );
}
