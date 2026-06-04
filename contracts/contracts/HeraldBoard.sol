// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title HeraldBoard — Paid on-chain announcement board
contract HeraldBoard {
    struct Post {
        address author;
        string title;
        string body;
        string link;
        string category;
        uint256 paid;
        uint256 expiresAt;
        uint256 createdAt;
    }

    Post[] public posts;
    mapping(address => uint256[]) public myPosts;
    address public owner;
    uint256 public constant BASE_FEE = 0.001 ether;
    uint256 public constant FEE_PER_DAY = 0.0003 ether;
    uint256 public totalCollected;

    event PostPublished(uint256 indexed id, address author, string title, uint256 expiresAt);

    constructor() { owner = msg.sender; }

    function publish(
        string calldata title,
        string calldata body,
        string calldata link,
        string calldata category,
        uint256 durationDays
    ) external payable returns (uint256) {
        require(durationDays >= 1 && durationDays <= 30, "1-30 days");
        uint256 required = BASE_FEE + FEE_PER_DAY * durationDays;
        require(msg.value >= required, "Insufficient fee");
        require(bytes(title).length > 0, "No title");
        require(bytes(body).length > 0, "No body");
        uint256 id = posts.length;
        uint256 expires = block.timestamp + durationDays * 1 days;
        posts.push(Post(msg.sender, title, body, link, category, msg.value, expires, block.timestamp));
        myPosts[msg.sender].push(id);
        totalCollected += msg.value;
        emit PostPublished(id, msg.sender, title, expires);
        return id;
    }

    function getActive(uint256 count) external view returns (
        address[] memory authors, string[] memory titles, string[] memory bodies,
        string[] memory links, string[] memory categories,
        uint256[] memory paids, uint256[] memory expiresAts
    ) {
        uint256 len = posts.length;
        uint256 active = 0;
        for (uint256 i = 0; i < len; i++) if (posts[i].expiresAt >= block.timestamp) active++;
        uint256 n = count > active ? active : count;
        authors = new address[](n); titles = new string[](n); bodies = new string[](n);
        links = new string[](n); categories = new string[](n);
        paids = new uint256[](n); expiresAts = new uint256[](n);
        uint256 j = 0;
        for (uint256 i = len; i > 0 && j < n; i--) {
            Post storage p = posts[i - 1];
            if (p.expiresAt >= block.timestamp) {
                authors[j] = p.author; titles[j] = p.title; bodies[j] = p.body;
                links[j] = p.link; categories[j] = p.category;
                paids[j] = p.paid; expiresAts[j] = p.expiresAt;
                j++;
            }
        }
    }

    function getAll(uint256 count) external view returns (
        address[] memory authors, string[] memory titles, string[] memory categories,
        uint256[] memory expiresAts, bool[] memory active
    ) {
        uint256 len = posts.length;
        uint256 n = count > len ? len : count;
        authors = new address[](n); titles = new string[](n); categories = new string[](n);
        expiresAts = new uint256[](n); active = new bool[](n);
        for (uint256 i = 0; i < n; i++) {
            Post storage p = posts[len - 1 - i];
            authors[i] = p.author; titles[i] = p.title; categories[i] = p.category;
            expiresAts[i] = p.expiresAt; active[i] = p.expiresAt >= block.timestamp;
        }
    }

    function withdraw() external {
        require(msg.sender == owner, "Not owner");
        (bool ok,) = owner.call{value: address(this).balance}("");
        require(ok, "Failed");
    }

    function total() external view returns (uint256) { return posts.length; }
    function feeFor(uint256 days_) external pure returns (uint256) { return BASE_FEE + FEE_PER_DAY * days_; }
}
