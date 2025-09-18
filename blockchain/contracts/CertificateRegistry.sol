// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CertificateRegistry
 * @notice Stores SHA-256 document hashes alongside issuer and timestamp for on-chain verification.
 *         Only the contract owner (deployer by default) can register new certificates to prevent spam.
 */
contract CertificateRegistry {
    struct Certificate {
        address issuer;
        uint256 timestamp;
        string metadata; // JSON string: { name, roll, universityCode, year }
    }

    address public immutable owner;

    // docHash (bytes32) => Certificate
    mapping(bytes32 => Certificate) private certificates;

    // Optional: to support getAllCertificates in a gas-conscious manner for small datasets
    bytes32[] private certificateHashes;

    event CertificateAdded(bytes32 indexed docHash, address indexed issuer, uint256 timestamp, string metadata);

    error NotOwner();
    error AlreadyExists();

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    /**
     * @notice Store a certificate hash with issuer and metadata. Only owner can add.
     * @param docHash SHA-256 document hash as bytes32
     * @param issuer Ethereum address of issuing institution (wallet performing issuance)
     * @param metadata JSON string containing minimal details (student name, roll, university code, year)
     */
    function addCertificate(bytes32 docHash, address issuer, string calldata metadata) external onlyOwner {
        if (certificates[docHash].timestamp != 0) revert AlreadyExists();
        certificates[docHash] = Certificate({issuer: issuer, timestamp: block.timestamp, metadata: metadata});
        certificateHashes.push(docHash);
        emit CertificateAdded(docHash, issuer, block.timestamp, metadata);
    }

    /**
     * @notice Verify if a hash exists and return issuer and timestamp.
     * @param docHash SHA-256 document hash as bytes32
     * @return exists Whether the hash is registered
     * @return issuer Address of the issuer
     * @return timestamp Unix timestamp of registration
     * @return metadata JSON string originally stored
     */
    function verifyCertificate(bytes32 docHash) external view returns (bool exists, address issuer, uint256 timestamp, string memory metadata) {
        Certificate memory cert = certificates[docHash];
        if (cert.timestamp == 0) {
            return (false, address(0), 0, "");
        }
        return (true, cert.issuer, cert.timestamp, cert.metadata);
    }

    /**
     * @notice Optional enumeration for admin analytics. Beware of gas if list grows large.
     */
    function getAllCertificates() external view returns (bytes32[] memory hashes, Certificate[] memory details) {
        uint256 len = certificateHashes.length;
        Certificate[] memory items = new Certificate[](len);
        for (uint256 i = 0; i < len; i++) {
            items[i] = certificates[certificateHashes[i]];
        }
        return (certificateHashes, items);
    }
}


