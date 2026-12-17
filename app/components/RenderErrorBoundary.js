import React from 'react';
import { Text } from 'react-native';

// Catches a render error in one part of a screen and shows a short message
// instead. Without it, a render error in a release build closes the app.
// Added for SP(m) 17.21 (Next-week preview: the app closed on "View week").
class RenderErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    if (this.props.onError) {
      this.props.onError(error);
    }
  }

  render() {
    if (this.state.failed) {
      return (
        <Text accessibilityRole="alert" style={this.props.style}>
          {this.props.message || 'This part could not be shown.'}
        </Text>
      );
    }
    return this.props.children;
  }
}

export default RenderErrorBoundary;
