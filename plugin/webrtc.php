<?php
/*
Plugin Name: WebRTC Chat Plugin
Description: A custom plugin to integrate WebRTC video chat functionality in WordPress.
Version: 1.0
Author: Amaan
*/

// Prevent direct access
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/save-meta/', [
        'methods'  => 'POST',
        'callback' => 'save_custom_postmeta',
    ]);
});

// Callback to handle saving post meta
function save_custom_postmeta($request) {
    $post_id    = $request->get_param('post_id');
    $rating = $request->get_param('rating');
    $comments = $request->get_param('comments');
    $call_duration = $request->get_param('duration');

    if (empty($post_id)) {
        return new WP_REST_Response([
            'success' => false,
            'message' => 'Missing post_id.'
        ], 400);
    }

    $updated_rating   = update_post_meta($post_id, 'feedback_rating', $rating);
    $updated_comments = update_post_meta($post_id, 'feedback_message', $comments);
    $updated_duration = update_post_meta($post_id, 'session_duration', $call_duration);

    return new WP_REST_Response([
        'success' => true,
        'updated' => [
            'feedback_rating'   => $updated_rating,
            'feedback_message'  => $updated_comments,
            'session_duration'  => $updated_duration
        ]
    ], 200);
}

// Enqueue plugin assets (CSS and JS)
function webrtc_chat_plugin_enqueue_scripts() {
    wp_enqueue_script( 'webrtc-socket-io', plugin_dir_url( __FILE__ ) . 'js/socket.io.min.js', array('jquery'), null, true );
    wp_enqueue_script( 'webrtc-chat-plugin-script', plugin_dir_url( __FILE__ ) . 'js/webrtc.js', array('jquery'), null, true );
    wp_enqueue_script( 'webrtc-socket-listeners', plugin_dir_url( __FILE__ ) . 'js/socketListeners.js', array('jquery'), null, true );

    wp_enqueue_style( 'webrtc-chat-plugin-style', plugin_dir_url( __FILE__ ) . 'css/webrtc.css', array(), null );
    wp_enqueue_style( 'webrtc-bootstrap-icons', 'https://cdn.jsdelivr.net/npm/bootstrap-icons/font/bootstrap-icons.css', array(), null );


    $user_id = get_current_user_id();
    $user = get_userdata($user_id);
    $first_name = get_user_meta($user_id, 'first_name', true);
    $last_name = get_user_meta($user_id, 'last_name', true);
    $user_name = $user_id == 1 ? $first_name : $first_name ." ". $last_name;
    
    // Set the allowed status based on user role
    if ($user) {
        $roles = $user->roles;

        if (in_array('administrator', $roles)) {
            $is_allowed = true;
        } elseif (in_array('mentor', $roles)) {
            $is_allowed = true;
        } else {
            $is_allowed = false;
        }
    } else {
        $is_allowed = false; // Default value if user is not logged in
    }

    // Pass the $is_allowed value to JavaScript
    wp_localize_script('webrtc-chat-plugin-script', 'user_data', array(
        'is_allowed' => $is_allowed,
        'user_name' => $user_name,
    ));

}
add_action( 'wp_enqueue_scripts', 'webrtc_chat_plugin_enqueue_scripts' );

function webrtc_redirect_if_not_logged_in() {
    if ( !is_user_logged_in() && is_page('live-session') ) {
        wp_redirect( site_url('/login-signup/') );
        exit;
    }
}
add_action('template_redirect', 'webrtc_redirect_if_not_logged_in');

// Shortcode to display WebRTC chat interface
function webrtc_chat_plugin_shortcode() {

    ob_start();
    ?>

    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.0.0/dist/css/bootstrap.min.css" integrity="sha384-Gn5384xqQ1aoWXA+058RXPxPg6fy4IWvTNh0E263XmFcJlSAwiGgFAW/dAiS6JXm" crossorigin="anonymous">
    <div class="webrtc-container">
        <div id="userListContainer">
            <p>Members in Room (<span style="color: #8BC34A;" id="userList">0</span>)</p>
        </div>
        <div class="body-container">
         <div class="video-container">
            <div id="videos">
                <div class="video-player video-player1">
                   <div class="video-play"><video class="video-player " id="local-video" autoplay playsinline></video></div>
                    <div class="username-overlay" id="local-username"></div>
                </div>

                <div class="video-player video-player2">
                    <video class="video-player video-play" id="remote-video" autoplay playsinline></video>
                    <div class="username-overlay" id="remote-username"></div>
                    <div class="video-timer"><span id="connection-timer">00:00</span></div>
                </div>
            </div>
            <div class="c-action-btn"> 
            <div class="action-btn">
                <button id="toggleMic"><i class="bi bi-mic-mute-fill"></i></i></button>
                <button id="toggleCam"><i class="bi bi-camera-video-off-fill"></i></button>
                <button id="shareScreenBtn"><i class="bi bi-box-arrow-up"></i></button>
                <button id="hangup" class="hangup-btn"><i class="fa fa-solid fa-phone" style="transform: rotate(135deg);"></i></button>
            </div>
            </div>
         </div>
            
            <div class="chat-container">
                <div class="card">
                    <div class="card-header">
                       <h3>
                       <i class="bi bi-chat-text"></i>
                       Chat
                       </h3>
                       <button id="close-chat-button"><i class="bi bi-x-circle"></i></button>
                    </div>
                    <div class="card-body text">
                        <div class="bottom-chat">
                        </div>
                    </div>

                    <div class="card-footer">
                        <div class="messagecontainer">
                            <div class="file">
                                <label for="file" class="label" title="Upload file"><i class="bi bi-file-earmark-plus-fill"></i></label>
                                <input type="file" id="file" accept="image/png, image/jpeg, image/jpg, application/pdf"/>
                            </div>
                            
                            <div class="input">
                                <input type="text" id="message-content" class="form-control rounded" placeholder="Enter message" aria-label="Enter message" aria-describedby="basic-addon2">
                            </div>
                            
                            <div class="send">
                                <button class="send-message-btn" id="send-message-btn" type="button"><i class="fa fa-solid fa-paper-plane"></i></button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <button id="mobile-view-chat"><i class="bi bi-chat-text"></i></button>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode( 'webrtc_chat', 'webrtc_chat_plugin_shortcode' );
